import { cacheLife } from "next/cache";
import { decode, splitHeadingBlocks } from "./html";

const ENDPOINT = process.env.WORDPRESS_GRAPHQL_URL ?? "https://techsche.com/graphql";
const ORIGIN = new URL(ENDPOINT).origin;
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; TechscheNextSite/1.0)" };

export type FaqItem = { id: string; question: string; answer: string[] };
export type FaqData = {
  eyebrow: string | null;
  heading: string | null;
  intro: string | null;
  items: FaqItem[];
  kicker: string | null;
  ctaTitle: string | null;
  ctaText: string | null;
};

const strip = (html: string) => html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, "");

async function fetchFaq(): Promise<FaqData> {
  "use cache";
  cacheLife("hours");

  const res = await fetch(`${ORIGIN}/faq/`, { headers: HEADERS });
  if (!res.ok) throw new Error(`FAQ page returned ${res.status}`);
  const html = (await res.text()).replace(/\\\//g, "/");
  const list = Object.values(splitHeadingBlocks(strip(html)));

  // the block that ends with "Still have any questions?" holds every question and answer
  const idx = list.findIndex((b) => b.lines.some((l) => /still have any questions/i.test(l)));
  if (idx < 0) throw new Error("Could not find the questions on the FAQ page");
  const block = list[idx];
  const stop = block.lines.findIndex((l) => /still have any questions/i.test(l));

  // a line ending in "?" starts a question; the lines after it are its answer
  const items: FaqItem[] = [];
  let current: FaqItem | null = null;
  for (const line of block.lines.slice(0, stop)) {
    if (line.endsWith("?")) {
      current = { id: `q${items.length}`, question: line, answer: [] };
      items.push(current);
    } else if (current) {
      current.answer.push(line);
    }
  }
  const unique = items.filter(
    (it, i) => it.answer.length > 0 && items.findIndex((o) => o.question === it.question) === i
  );
  if (unique.length === 0) throw new Error("No questions could be read from the FAQ page");

  const description =
    html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']+)["']/i)?.[1] ??
    html.match(/<meta[^>]+property=["']og:description["'][^>]*content=["']([^"']+)["']/i)?.[1];

  const cta = list.find((b) => /contact us now/i.test(b.title));
  const eyebrow = list[0]?.title && list[0].title.length < 24 ? list[0].title : null;
  const heading = list[1]?.title && list[1].title.length < 60 ? list[1].title : null;

  console.info(`FAQ: ${unique.length} questions`);
  return {
    eyebrow,
    heading,
    intro: description ? decode(description) : null,
    items: unique,
    kicker: block.lines[stop] ?? null,
    ctaTitle: cta?.title ?? null,
    ctaText: cta?.lines[0] ?? null,
  };
}

export async function getFaq(): Promise<FaqData | null> {
  try {
    return await fetchFaq();
  } catch (error) {
    console.error("Could not load the FAQ page from WordPress:", String(error).slice(0, 300));
    return null;
  }
}