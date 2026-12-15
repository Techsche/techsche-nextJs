import { cacheLife } from "next/cache";
import { decode } from "./html";

const ENDPOINT = process.env.WORDPRESS_GRAPHQL_URL ?? "https://techsche.com/graphql";
export const WORDPRESS_ORIGIN = new URL(ENDPOINT).origin;

export type JobSection = { heading: string | null; paragraphs: string[]; bullets: string[] };

export type JobDetail = {
  slug: string;
  title: string;
  postedAt: string | null;
  category: string | null;
  type: string | null;
  location: string | null;
  description: string | null;
  sections: JobSection[];
};

const plain = (html: string) =>
  decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const metaContent = (html: string, property: string) => {
  const a = html.match(new RegExp(`(?:property|name)=["']${property}["'][^>]*content=["']([^"']*)["']`, "i"));
  const b = html.match(new RegExp(`content=["']([^"']*)["'][^>]*(?:property|name)=["']${property}["']`, "i"));
  const value = a?.[1] ?? b?.[1];
  return value ? decode(value) : null;
};

// Returns null when WordPress says "not found". Throws on other problems, so they are not cached.
async function fetchJob(slug: string): Promise<JobDetail | null> {
  "use cache";
  cacheLife("hours");

  const res = await fetch(`${WORDPRESS_ORIGIN}/jobs/${encodeURIComponent(slug)}/`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; TechscheNextSite/1.0)" },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Job page returned ${res.status}`);
  const html = await res.text();

  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (!h1 || h1.index === undefined) throw new Error("Could not find the job title on the page");
  const title = plain(h1[1]);

  // Take everything between the title and the "Apply for this position" heading
  const afterTitle = html.slice(h1.index + h1[0].length);
  const end = afterTitle.search(/Apply for this position/i);
  const chunk = (end > 0 ? afterTitle.slice(0, end) : afterTitle.slice(0, 20000)).replace(/<[^>]*$/, "");

  const text = chunk
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<h[2-6][^>]*>([\s\S]*?)<\/h[2-6]>/gi, (_, t) => `\n## ${plain(t)}\n`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, t) => `\n• ${plain(t)}\n`)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|ul|ol)>/gi, "\n")
    .replace(/<[^>]+>/g, "");

  const lines = decode(text).split("\n").map((l) => l.trim()).filter(Boolean);

  const meta: Record<"category" | "type" | "location", string | null> = {
    category: null, type: null, location: null,
  };
  const labels: [keyof typeof meta, RegExp][] = [
    ["category", /^job category:?\s*(.*)$/i],
    ["type", /^job type:?\s*(.*)$/i],
    ["location", /^job location:?\s*(.*)$/i],
  ];

  const sections: JobSection[] = [];
  let current: JobSection | null = null;
  let waitingFor: keyof typeof meta | null = null;

  for (const line of lines) {
    if (waitingFor) { meta[waitingFor] = line; waitingFor = null; continue; }
    if (/^(author|date|category):/i.test(line)) continue;

    const hit = labels.find(([, re]) => re.test(line));
    if (hit) {
      const value = line.match(hit[1])?.[1]?.trim();
      if (value) meta[hit[0]] = value; else waitingFor = hit[0];
      continue;
    }

    if (line.startsWith("## ")) {
      current = { heading: line.slice(3).replace(/:$/, "").trim(), paragraphs: [], bullets: [] };
      sections.push(current);
    } else if (current) {
      if (line.startsWith("• ")) current.bullets.push(line.slice(2));
      else current.paragraphs.push(line);
    }
  }

  return {
    slug,
    title,
    postedAt: metaContent(html, "article:published_time"),
    category: meta.category,
    type: meta.type,
    location: meta.location,
    description: metaContent(html, "og:description"),
    sections: sections.filter((s) => s.paragraphs.length || s.bullets.length),
  };
}

// failed = true means WordPress could not be reached or read (different from "job not found")
export async function getJob(slug: string): Promise<{ job: JobDetail | null; failed: boolean }> {
  if (!/^[a-z0-9-]+$/i.test(slug)) return { job: null, failed: false };
  try {
    return { job: await fetchJob(slug), failed: false };
  } catch (error) {
    console.error("Could not load job from WordPress:", error);
    return { job: null, failed: true };
  }
}