import { cacheLife } from "next/cache";
import { decode, toLines, splitHeadingBlocks } from "./html";

const ENDPOINT = process.env.WORDPRESS_GRAPHQL_URL ?? "https://techsche.com/graphql";
const ORIGIN = new URL(ENDPOINT).origin;
const HOST = new URL(ENDPOINT).hostname.replace(/^www\./, "");
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; TechscheNextSite/1.0)" };

// Category names seen on the live portfolio page. More are picked up from the page's own filter.
const SEED_CATEGORIES = ["Digital Marketing", "Development"];

const UPLOAD_RE = /https?:\/\/[^\s"'<>()\\,]+?\/wp-content\/uploads\/[^\s"'<>()\\,]+?\.(?:jpe?g|png|webp|gif|avif)/gi;
const SIZE_SUFFIX = /-(\d+)x\d+(?=\.\w+$)/;

export type PortfolioItem = {
  id: string;
  title: string;
  category: string | null;
  url: string | null;   // the client's site / Instagram page
  image: string | null;
};
export type PortfolioData = {
  heading: string | null;
  subheading: string | null;
  text: string | null;
  items: PortfolioItem[];
};

/* ---------------- Helpers ---------------- */

const strip = (html: string) => html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, "");
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const widthOf = (url: string) => Number(url.match(SIZE_SUFFIX)?.[1] ?? Infinity);
const bestImage = (url: string) => (widthOf(url) < 500 ? url.replace(SIZE_SUFFIX, "") : url);
const uploads = (s: string) => (s.match(UPLOAD_RE) ?? []).filter((u) => !/(logo|favicon)/i.test(u));

// "LearnZone LearnZone Development" -> { title: "LearnZone", category: "Development" }
function parseCard(lines: string[], categories: string[]) {
  let text = lines.join(" ").replace(/\s+/g, " ").trim();
  let category: string | null = null;
  for (const c of categories) {
    if (text.toLowerCase().endsWith(c.toLowerCase())) {
      category = c;
      text = text.slice(0, text.length - c.length).trim();
      break;
    }
  }
  const words = text.split(" ");
  const half = words.length / 2;
  if (words.length % 2 === 0 && words.slice(0, half).join(" ") === words.slice(half).join(" ")) {
    text = words.slice(0, half).join(" "); // title shown twice
  }
  return category && text ? { title: text, category } : null;
}

/* ---------------- Way 1: read the live portfolio page ---------------- */

async function readHtml(): Promise<PortfolioData> {
  const res = await fetch(`${ORIGIN}/portfolio/`, { headers: HEADERS });
  if (!res.ok) throw new Error(`Portfolio page returned ${res.status}`);
  const html = (await res.text()).replace(/\\\//g, "/");
  const text = strip(html);

  // category names from the page's own filter
  const at = text.search(/All Categories/i);
  const near = at >= 0 ? toLines(text.slice(at, at + 2500)) : [];
  const stop = near.findIndex((l, i) => i > 0 && /load more/i.test(l));
  const found = near
    .slice(1, stop > 0 ? stop : 7)
    .filter((l) => l.length <= 30 && !/^all\b/i.test(l));
  const categories = [...new Set([...found, ...SEED_CATEGORIES])].sort((a, b) => b.length - a.length);

  // every external link whose text ends with a category is a project card
  const cards: { start: number; end: number; title: string; category: string; url: string }[] = [];
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const href = m[1].match(/href=["']([^"']+)["']/i)?.[1];
    if (!href || !/^https?:/i.test(href)) continue;
    const url = decode(href);
    let host = "";
    try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { continue; }
    if (host === HOST) continue;
    const parsed = parseCard(toLines(strip(m[2])), categories);
    if (!parsed) continue;
    if (cards.some((c) => c.title === parsed.title && c.url === url)) continue;
    cards.push({ start: m.index, end: m.index + m[0].length, ...parsed, url });
  }

  // find each card's photo near its link
  const images = cards.map((c, i) => {
    const prevEnd = i > 0 ? cards[i - 1].end : 0;
    const before = html.slice(Math.max(prevEnd, c.start - 2500), c.end);
    const nextStart = i < cards.length - 1 ? cards[i + 1].start : c.end + 1500;
    const after = html.slice(c.end, Math.min(nextStart, c.end + 1500));
    const pick = uploads(before).pop() ?? uploads(after)[0];
    return pick ? bestImage(pick) : null;
  });
  // a photo shared by several cards was probably picked up by mistake: drop it
  const uses = new Map<string, number>();
  images.forEach((img) => img && uses.set(img, (uses.get(img) ?? 0) + 1));

  const items: PortfolioItem[] = cards.map((c, i) => ({
    id: `${norm(c.title)}-${i}`,
    title: c.title,
    category: c.category,
    url: c.url,
    image: images[i] && uses.get(images[i]!) === 1 ? images[i] : null,
  }));

  // page heading + intro text
  const blocks = Object.values(splitHeadingBlocks(text));
  const [first, second] = blocks;
  const intro: string[] = [];
  for (const line of second?.lines ?? []) {
    if (items[0] && line.startsWith(items[0].title)) break;
    intro.push(line);
    if (intro.length === 3) break;
  }

  return {
    heading: first?.title ?? null,
    subheading: second?.title ?? null,
    text: intro.join(" ") || null,
    items,
  };
}

/* ---------------- Way 2: WordPress REST API (gives photos + every project) ---------------- */

type RestItem = {
  id: number;
  link: string;
  title: { rendered: string };
  acf?: Record<string, unknown>;
  _embedded?: {
    "wp:featuredmedia"?: {
      source_url?: string;
      media_details?: { sizes?: Record<string, { source_url: string }> };
    }[];
    "wp:term"?: { taxonomy: string; name: string }[][];
  };
};

async function readRest(): Promise<PortfolioItem[]> {
  for (const base of ["portfolio", "portfolios", "project", "projects", "work", "works"]) {
    const res = await fetch(
      `${ORIGIN}/wp-json/wp/v2/${base}?per_page=100&_embed=wp:featuredmedia,wp:term`,
      { headers: HEADERS }
    );
    if (!res.ok) continue;
    const list = (await res.json()) as RestItem[];
    if (!Array.isArray(list) || list.length === 0) continue;

    return list.map((raw) => {
      const media = raw._embedded?.["wp:featuredmedia"]?.[0];
      const terms = (raw._embedded?.["wp:term"] ?? []).flat();
      const category = terms.find((t) => !/(post_tag|post_format)/.test(t.taxonomy))?.name;
      const external = Object.values(raw.acf ?? {}).find(
        (v): v is string => typeof v === "string" && /^https?:\/\//.test(v) && !v.includes(HOST)
      );
      return {
        id: String(raw.id),
        title: decode(raw.title.rendered),
        category: category ? decode(category) : null,
        url: external ?? raw.link,
        image: media?.media_details?.sizes?.large?.source_url ?? media?.source_url ?? null,
      };
    });
  }
  throw new Error("No public REST route found for portfolio items");
}

/* ---------------- Combine ---------------- */

async function fetchPortfolio(): Promise<PortfolioData> {
  "use cache";
  cacheLife("hours");

  const [htmlResult, restResult] = await Promise.allSettled([readHtml(), readRest()]);
  const page = htmlResult.status === "fulfilled" ? htmlResult.value : null;
  const api = restResult.status === "fulfilled" ? restResult.value : [];

  if (!page && api.length === 0) {
    throw new Error(`Portfolio unavailable. Page: ${String(htmlResult.status === "rejected" ? htmlResult.reason : "")}`);
  }

  let items: PortfolioItem[];
  if (api.length > 0) {
    // REST has every project and photo; the live page knows the real client links
    const byTitle = new Map((page?.items ?? []).map((p) => [norm(p.title), p]));
    items = api.map((a) => {
      const p = byTitle.get(norm(a.title));
      return {
        ...a,
        url: p?.url ?? a.url,
        category: a.category ?? p?.category ?? null,
        image: a.image ?? p?.image ?? null,
      };
    });
  } else {
    items = page?.items ?? [];
  }
  if (items.length === 0) throw new Error("No portfolio items could be found");

  console.info(
    `Portfolio: ${items.length} items, ${items.filter((i) => i.image).length} with photos, ` +
      `source: ${api.length > 0 ? "REST + page" : "page only"}`
  );
  return {
    heading: page?.heading ?? null,
    subheading: page?.subheading ?? null,
    text: page?.text ?? null,
    items,
  };
}

export async function getPortfolio(): Promise<PortfolioData | null> {
  try {
    return await fetchPortfolio();
  } catch (error) {
    console.error("Could not load portfolio from WordPress:", String(error).slice(0, 300));
    return null;
  }
}