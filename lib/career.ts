import { cacheLife } from "next/cache";
import { gql } from "graphql-request";
import { wordpress } from "./wordpress";
import { decode, toLines, splitHeadingBlocks } from "./html";

const ENDPOINT = process.env.WORDPRESS_GRAPHQL_URL ?? "https://techsche.com/graphql";
const ORIGIN = new URL(ENDPOINT).origin;
export const WORDPRESS_CAREER_URL = `${ORIGIN}/career/`;

/* ---------------- Page text + hiring contacts ---------------- */

export type CareerData = {
  title: string;
  heading: string | null;
  intro: string | null;
  phone: string | null;
  phoneLabel: string | null;
  email: string | null;
  emailLabel: string | null;
};

const CAREER_QUERY = gql`
  query CareerPage {
    page(id: "/career/", idType: URI) {
      title
      content
    }
  }
`;

async function fetchCareerPage(): Promise<CareerData> {
  "use cache";
  cacheLife("hours");

  const data = await wordpress.request<{ page: { title: string; content: string } | null }>(CAREER_QUERY);
  if (!data.page?.content) throw new Error("Career page has no content in WordPress");
  const html = data.page.content;
  const blocks = splitHeadingBlocks(html);
  const all = Object.values(blocks);

  const introBlock = all.find((b) => /join our team/i.test(b.title));
  const phoneBlock = all.find((b) => /hiring team/i.test(b.title));
  const emailBlock = all.find((b) => /resume/i.test(b.title));

  const phone =
    phoneBlock?.lines.find((l) => /\+?\d[\d\s-]{7,}/.test(l)) ??
    html.match(/href=["']tel:([^"']+)["']/i)?.[1] ??
    null;
  const email =
    html.match(/mailto:([^"'?\s]+)/i)?.[1] ??
    html.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ??
    null;

  return {
    title: data.page.title ?? "Career",
    heading: introBlock?.title ?? null,
    intro: introBlock?.lines.find((l) => l.length > 40) ?? null,
    phone,
    phoneLabel: phoneBlock?.title ?? null,
    email,
    emailLabel: emailBlock?.title ?? null,
  };
}

export async function getCareerPage(): Promise<CareerData | null> {
  try {
    return await fetchCareerPage();
  } catch (error) {
    console.error("Could not load career page from WordPress:", error);
    return null;
  }
}

/* ---------------- Job listings ---------------- */

export type Job = {
  id: string;
  title: string;
  url: string;
  categories: string[];
  types: string[];
  locations: string[];
  tags: string[]; // anything we could not sort into category / type / location
};

type RestTerm = { taxonomy: string; name: string };
type RestJob = {
  id: number;
  link: string;
  title: { rendered: string };
  _embedded?: { "wp:term"?: RestTerm[][] };
};

// Way 1 (best): WordPress REST API. Works if the jobs type is shared publicly.
async function jobsFromRest(): Promise<Job[]> {
  for (const base of ["jobs", "job", "job-listing", "job_listing", "careers"]) {
    const res = await fetch(`${ORIGIN}/wp-json/wp/v2/${base}?per_page=50&_embed=wp:term`);
    if (!res.ok) continue;
    const items = (await res.json()) as RestJob[];
    if (!Array.isArray(items)) continue;
    return items.map((item) => {
      const terms = (item._embedded?.["wp:term"] ?? []).flat();
      const pick = (word: string) =>
        terms.filter((t) => t.taxonomy.toLowerCase().includes(word)).map((t) => decode(t.name));
      return {
        id: String(item.id),
        title: decode(item.title.rendered),
        url: item.link,
        categories: pick("categ"),
        types: pick("type"),
        locations: pick("locat"),
        tags: [],
      };
    });
  }
  throw new Error("No public REST route found for jobs");
}

// Way 2 (bridge): read the job cards from the live careers page.
async function jobsFromHtml(): Promise<Job[]> {
  const res = await fetch(WORDPRESS_CAREER_URL, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; TechscheNextSite/1.0)" },
  });
  if (!res.ok) throw new Error(`Careers page returned ${res.status}`);
  const html = await res.text();

  // The page's filter dropdowns tell us which words are categories, types or locations
  const options = { category: new Set<string>(), type: new Set<string>(), location: new Set<string>() };
  for (const [, inner] of html.matchAll(/<select[^>]*>([\s\S]*?)<\/select>/gi)) {
    const names = [...inner.matchAll(/<option[^>]*>([\s\S]*?)<\/option>/gi)].map((o) =>
      decode(o[1].replace(/<[^>]+>/g, "")).trim()
    );
    const kind = /categ/i.test(names[0] ?? "") ? "category"
      : /type/i.test(names[0] ?? "") ? "type"
      : /locat/i.test(names[0] ?? "") ? "location" : null;
    if (kind) names.filter((n) => n && !/^all\b/i.test(n)).forEach((n) => options[kind].add(n));
  }

  // Every link to /jobs/<name>/ is a job card
  const cards = new Map<string, string[]>();
  const re = /<a\b[^>]*href=["'](https?:\/\/[^"']*\/jobs\/[^"'/]+\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const lines = toLines(m[2].replace(/<\/(span|a|small|strong|em)>/gi, "</$1>\n")).filter(
      (l) => !/^more details$/i.test(l)
    );
    cards.set(m[1], [...(cards.get(m[1]) ?? []), ...lines]);
  }

  const jobs: Job[] = [];
  for (const [url, lines] of cards) {
    if (lines.length === 0) continue;
    const [title, ...rest] = [...new Set(lines)];
    jobs.push({
      id: url,
      title,
      url,
      categories: rest.filter((l) => options.category.has(l)),
      types: rest.filter((l) => options.type.has(l)),
      locations: rest.filter((l) => options.location.has(l)),
      tags: rest.filter(
        (l) => !options.category.has(l) && !options.type.has(l) && !options.location.has(l)
      ),
    });
  }
  if (jobs.length === 0) throw new Error("No job cards found in the careers page HTML");
  return jobs;
}

async function fetchJobs(): Promise<Job[]> {
  "use cache";
  cacheLife("hours");
  try {
    return await jobsFromRest();
  } catch (restError) {
    console.warn("Jobs via REST not available, reading the careers page instead:", String(restError));
    return await jobsFromHtml(); // throws if this fails too, so a failure is not cached
  }
}

export async function getJobs(): Promise<Job[] | null> {
  try {
    return await fetchJobs();
  } catch (error) {
    console.error("Could not load job listings from WordPress:", error);
    return null;
  }
}