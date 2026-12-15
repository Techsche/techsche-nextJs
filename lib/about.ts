import { cacheLife } from "next/cache";
import { decode, toLines, splitHeadingBlocks } from "./html";

const ENDPOINT = process.env.WORDPRESS_GRAPHQL_URL ?? "https://techsche.com/graphql";
const ORIGIN = new URL(ENDPOINT).origin;
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; TechscheNextSite/1.0)" };

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  group: string;
  image: string | null;
};
type Section = { label: string; title: string | null; points: string[] };
export type AboutData = {
  eyebrow: string | null;
  heading: string | null;
  intro: string | null;
  team: TeamMember[];
  approach: Section | null;
  expertise: string[];
  expertiseLinks: { label: string; url: string }[];
  emphasis: Section | null;
  logos: { src: string; alt: string }[];
  closing: string | null;
};

/* ---------------- Helpers ---------------- */

const strip = (html: string) => html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, "");
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const sentences = (text: string) =>
  text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);

// Department shown in the filter. Worked out from the job title (it is not stored in WordPress).
function groupOf(role: string): string {
  if (/chief|\bceo\b|\bcmo\b/i.test(role)) return "Leadership";
  if (/\bhr\b|human resource/i.test(role)) return "HR";
  if (/academic|business development/i.test(role)) return "Business & Academics";
  if (/seo/i.test(role)) return "SEO";
  if (/digital marketing/i.test(role)) return "Digital Marketing";
  if (/creative|media/i.test(role)) return "Creative & Media";
  if (/development|developer|engineer/i.test(role)) return "Development";
  return "Team";
}

function imgTags(html: string) {
  const out: { alt: string; src: string }[] = [];
  for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
    const attr = (n: string) => tag.match(new RegExp(`\\s${n}=["']([^"']*)["']`, "i"))?.[1];
    const src = [attr("data-lazy-src"), attr("data-src"), attr("src")].find(
      (s) => s && !s.startsWith("data:")
    );
    if (src) out.push({ alt: decode(attr("alt") ?? "").trim(), src: decode(src) });
  }
  return out;
}

/* ---------------- Read the live About page ---------------- */

async function fetchAbout(): Promise<AboutData> {
  "use cache";
  cacheLife("hours");

  const res = await fetch(`${ORIGIN}/about-us/`, { headers: HEADERS });
  if (!res.ok) throw new Error(`About page returned ${res.status}`);
  const html = (await res.text()).replace(/\\\//g, "/");
  const text = strip(html);
  const list = Object.values(splitHeadingBlocks(text));
  const intro = list[0];
  if (!intro) throw new Error("No headings found on the About page");

  // small label above the main heading ("Branding Partner")
  const at = text.indexOf(intro.title);
  const before = at > 0 ? toLines(text.slice(0, at)) : [];
  const last = before[before.length - 1];
  const eyebrow = last && last.length < 40 ? last : null;

  // team: every heading between the intro and "/ Approach" is a person, the line after it is the job title
  const imgs = imgTags(text);
  const byAlt = new Map(imgs.map((i) => [norm(i.alt), i.src]));
  const iApproach = list.findIndex((b) => /^\/\s*approach/i.test(b.title));
  const team: TeamMember[] = (iApproach > 1 ? list.slice(1, iApproach) : [])
    .filter((b) => b.lines[0])
    .map((b, i) => ({
      id: `${norm(b.title)}-${i}`,
      name: b.title,
      role: b.lines[0],
      group: groupOf(b.lines[0]),
      image: byAlt.get(norm(b.title)) ?? null,
    }))
    .sort((a, b) => Number(b.group === "Leadership") - Number(a.group === "Leadership"));

  // "/ Approach" + "What We Do" + paragraph, "/ Emphasis" + "Why We're…" + paragraph
  const section = (re: RegExp): Section | null => {
    const i = list.findIndex((b) => re.test(b.title));
    if (i < 0) return null;
    const heading = list[i + 1];
    const para =
      [...(heading?.lines ?? []), list[i + 2]?.title ?? "", ...(list[i + 2]?.lines ?? [])].find(
        (l) => l.length > 60
      ) ?? "";
    return { label: list[i].title.replace(/^\/\s*/, ""), title: heading?.title ?? null, points: sentences(para) };
  };

  // expertise ticker words + the two buttons
  const exp = text.match(/\/\s*Expertise([\s\S]*?)(?=\/\s*Review|\/\s*Emphasis)/i)?.[1] ?? "";
  const expertiseLinks = [...exp.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
    .map(([, url, inner]) => ({ label: toLines(inner).join(" "), url: decode(url) }))
    .filter((l) => l.label);
  const linkLabels = new Set(expertiseLinks.map((l) => l.label));
  const expertise = [...new Set(toLines(exp))].filter((l) => l.length > 2 && !linkLabels.has(l) && !l.startsWith("/"));

  // client logos sit between "Why We're the Right Choice" and the footer heading
  const from = text.search(/Right Choice/i);
  const to = text.search(/make it happen/i);
  const seen = new Set<string>();
  const logos = (from >= 0 && to > from ? imgTags(text.slice(from, to)) : []).filter((l) => {
    if (seen.has(l.src)) return false;
    seen.add(l.src);
    return true;
  });

  const data: AboutData = {
    eyebrow,
    heading: intro.title,
    intro: intro.lines.find((l) => l.length > 60) ?? null,
    team,
    approach: section(/^\/\s*approach/i),
    expertise,
    expertiseLinks,
    emphasis: section(/^\/\s*emphasis/i),
    logos,
    closing: list.find((b) => /make it happen/i.test(b.title))?.title ?? null,
  };

  console.info(
    `About: ${team.length} team members (${team.filter((m) => m.image).length} with photos), ` +
      `${logos.length} client logos`
  );
  return data;
}

export async function getAbout(): Promise<AboutData | null> {
  try {
    return await fetchAbout();
  } catch (error) {
    console.error("Could not load the About page from WordPress:", String(error).slice(0, 300));
    return null;
  }
}