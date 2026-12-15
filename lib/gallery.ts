import { cacheLife } from "next/cache";
import { gql } from "graphql-request";
import { wordpress } from "./wordpress";
import { decode } from "./html";

export type GalleryImage = { id: string; thumb: string; full: string; alt: string };

const QUERY = gql`
  query GalleryPage {
    page(id: "/gallery/", idType: URI) {
      content
    }
  }
`;

const UPLOAD_RE = /https?:\/\/[^\s"'<>()\\,]+?\/wp-content\/uploads\/[^\s"'<>()\\,]+?\.(?:jpe?g|png|webp|gif|avif)/gi;
const SIZE_SUFFIX = /-(\d+)x\d+(?=\.\w+$)/;

async function fetchGallery(): Promise<GalleryImage[]> {
  "use cache";
  cacheLife("hours");

  const data = await wordpress.request<{ page: { content: string } | null }>(QUERY);
  if (!data.page?.content) throw new Error("Gallery page has no content in WordPress");
  const html = data.page.content.replace(/\\\//g, "/"); // JSON-escaped slashes

  const fullOf = (url: string) => url.replace(SIZE_SUFFIX, "");

  // alt text from <img> tags
  const alts = new Map<string, string>();
  for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
    const alt = tag.match(/\balt=["']([^"']*)["']/i)?.[1]?.trim();
    if (!alt) continue;
    for (const url of tag.match(UPLOAD_RE) ?? []) alts.set(fullOf(url), decode(alt));
  }

  // every uploaded image mentioned anywhere in the page, grouped by original file
  const variants = new Map<string, string[]>();
  for (const url of html.match(UPLOAD_RE) ?? []) {
    const full = fullOf(url);
    if (/(logo|favicon)/i.test(full)) continue;
    variants.set(full, [...(variants.get(full) ?? []), url]);
  }

  const widthOf = (url: string) => Number(url.match(SIZE_SUFFIX)?.[1] ?? Infinity);

  return [...variants.entries()].map(([full, urls], i) => {
    const sorted = [...new Set(urls)].sort((a, b) => widthOf(a) - widthOf(b));
    const thumb = sorted.find((u) => widthOf(u) >= 600) ?? sorted[sorted.length - 1];
    return { id: full, thumb, full, alt: alts.get(full) ?? `Techsche gallery image ${i + 1}` };
  });
}

export async function getGallery(): Promise<GalleryImage[] | null> {
  try {
    return await fetchGallery();
  } catch (error) {
    console.error("Could not load gallery from WordPress:", error);
    return null;
  }
}