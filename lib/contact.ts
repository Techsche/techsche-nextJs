// Reads the WordPress "Contact" page using your existing connection in lib/wordpress.ts
import { cacheLife } from "next/cache";
import { gql } from "graphql-request";
import { wordpress } from "./wordpress";

export type ContactData = {
  title: string;
  heading: string | null;
  intro: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  hours: string[];
  socials: { name: string; url: string }[];
};

const CONTACT_QUERY = gql`
  query ContactPage {
    page(id: "/contact/", idType: URI) {
      title
      content
    }
  }
`;

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[\u200B-\u200D\uFEFF]/g, "");

const toLines = (html: string) =>
  decode(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

const SOCIAL_SITES: Record<string, string> = {
  "behance.net": "Behance",
  "instagram.com": "Instagram",
  "facebook.com": "Facebook",
  "pinterest.": "Pinterest",
  "twitter.com": "X / Twitter",
  "x.com": "X / Twitter",
  "linkedin.com": "LinkedIn",
  "youtube.com": "YouTube",
};

// Fetches and parses the page. It is cached for hours by Next.js.
// If WordPress fails, it throws, so a failure is NOT cached.
async function fetchContactPage(): Promise<ContactData> {
  "use cache";
  cacheLife("hours");

  const data = await wordpress.request<{
    page: { title: string; content: string } | null;
  }>(CONTACT_QUERY);
  const page = data.page;
  if (!page?.content) throw new Error("Contact page has no content in WordPress");
  const html = page.content;

  // Split Elementor output into "heading + the text after it" blocks
  const blocks: Record<string, { title: string; lines: string[] }> = {};
  const re = /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[1-6][^>]*>|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const title = toLines(m[2]).join(" ");
    const key = title.toLowerCase().replace(/:$/, "").trim();
    if (key && !blocks[key]) blocks[key] = { title, lines: toLines(m[3]) };
  }

  const emailMatch =
    html.match(/mailto:([^"'?\s]+)/i)?.[1] ??
    (blocks["email"]?.lines ?? []).join(" ").match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ??
    null;

  const socials: ContactData["socials"] = [];
  for (const [, url] of html.matchAll(/href=["'](https?:\/\/[^"']+)["']/gi)) {
    const site = Object.keys(SOCIAL_SITES).find((d) => url.includes(d));
    if (site && !socials.some((s) => s.url === url)) {
      socials.push({ name: SOCIAL_SITES[site], url });
    }
  }

  const intro = Object.entries(blocks).find(([k]) => k.startsWith("get in touch"))?.[1];
  return {
    title: page.title ?? "Contact",
    heading: intro?.title ?? null,
    intro: intro?.lines.find((l) => l.length > 40 && !/^\d+\s*[+\-]\s*\d+\s*=?$/.test(l)) ?? null,
    address: blocks["address"]?.lines.join(", ") || null,
    phone: blocks["phone"]?.lines[0] || null,
    email: emailMatch,
    hours: blocks["business hours"]?.lines ?? [],
    socials,
  };
}

export async function getContactPage(): Promise<ContactData | null> {
  try {
    return await fetchContactPage();
  } catch (error) {
    console.error("Could not load contact page from WordPress:", error);
    return null;
  }
}