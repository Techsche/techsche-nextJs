import { cacheLife } from "next/cache";
import { gql } from "graphql-request";
import { wordpress } from "./wordpress";
import { decode, toLines } from "./html";

const ENDPOINT = process.env.WORDPRESS_GRAPHQL_URL ?? "https://techsche.com/graphql";
const ORIGIN = new URL(ENDPOINT).origin;
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; TechscheNextSite/1.0)",
  Accept: "application/json",
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  date: string;      // e.g. "Nov 4, 2026"
  dateIso: string;
  excerpt: string;
  image: { url: string; alt: string } | null;
  categories: string[];
};
export type BlogArticle = BlogPost & { content: string; minutes: number };

/* ---------------- Helpers ---------------- */

const formatDate = (iso: string) => {
  const withZone = /(Z|[+-]\d\d:\d\d)$/.test(iso) ? iso : `${iso}Z`;
  return new Date(withZone).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
};

const shorten = (text: string, max = 170) =>
  text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;

const short = (error: unknown) => String(error).slice(0, 300);

function toArticle(post: BlogPost, rawContent: string): BlogArticle {
  const content = rawContent.replace(/<script[\s\S]*?<\/script>/gi, "");
  const words = toLines(content).join(" ").split(/\s+/).filter(Boolean).length;
  return { ...post, content, minutes: Math.max(1, Math.round(words / 200)) };
}

/* ---------------- Way 1: WordPress REST API ---------------- */

type RestPost = {
  id: number;
  slug: string;
  date: string;
  title: { rendered: string };
  excerpt?: { rendered: string };
  content?: { rendered: string };
  _embedded?: {
    "wp:featuredmedia"?: { source_url?: string; alt_text?: string }[];
    "wp:term"?: { taxonomy: string; name: string }[][];
  };
};

const EMBED = "_embed=wp:featuredmedia,wp:term";

function postFromRest(raw: RestPost): BlogPost {
  const media = raw._embedded?.["wp:featuredmedia"]?.[0];
  const terms = (raw._embedded?.["wp:term"] ?? []).flat();
  return {
    id: String(raw.id),
    title: decode(raw.title.rendered),
    slug: raw.slug,
    date: formatDate(raw.date),
    dateIso: raw.date,
    excerpt: shorten(toLines(raw.excerpt?.rendered ?? "").join(" ")),
    image: media?.source_url ? { url: media.source_url, alt: decode(media.alt_text ?? "") } : null,
    categories: terms.filter((t) => t.taxonomy === "category").map((t) => decode(t.name)),
  };
}

async function restGet<T>(path: string): Promise<T> {
  const res = await fetch(`${ORIGIN}/wp-json/wp/v2/${path}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`REST ${path.split("?")[0]} returned ${res.status}`);
  return (await res.json()) as T;
}

/* ---------------- Way 2 (backup): WPGraphQL ---------------- */

type GqlPost = {
  databaseId: number;
  title: string;
  slug: string;
  date: string;
  excerpt?: string | null;
  content?: string | null;
  featuredImage?: { node?: { sourceUrl?: string | null; altText?: string | null } | null } | null;
  categories?: { nodes?: { name: string }[] } | null;
};

const GQL_FIELDS = `
  databaseId title slug date excerpt
  featuredImage { node { sourceUrl altText } }
  categories { nodes { name } }
`;

function postFromGraphql(raw: GqlPost): BlogPost {
  const img = raw.featuredImage?.node;
  return {
    id: String(raw.databaseId),
    title: decode(raw.title),
    slug: raw.slug,
    date: formatDate(raw.date),
    dateIso: raw.date,
    excerpt: shorten(toLines(raw.excerpt ?? "").join(" ")),
    image: img?.sourceUrl ? { url: img.sourceUrl, alt: decode(img.altText ?? "") } : null,
    categories: (raw.categories?.nodes ?? []).map((c) => decode(c.name)),
  };
}

/* ---------------- All posts ---------------- */

async function fetchPosts(): Promise<BlogPost[]> {
  "use cache";
  cacheLife("hours");
  try {
    return (await restGet<RestPost[]>(`posts?per_page=100&${EMBED}`)).map(postFromRest);
  } catch (restError) {
    console.warn("Posts via REST failed, trying GraphQL:", short(restError));
    const data = await wordpress.request<{ posts: { nodes: GqlPost[] } }>(
      gql`query BlogPosts { posts(first: 100) { nodes { ${GQL_FIELDS} } } }`
    );
    return data.posts.nodes.map(postFromGraphql);
  }
}

export async function getPosts(): Promise<BlogPost[] | null> {
  try {
    return await fetchPosts();
  } catch (error) {
    console.error("Could not load blog posts from WordPress:", short(error));
    return null;
  }
}

/* ---------------- One post ---------------- */

async function fetchPost(slug: string): Promise<BlogArticle | null> {
  "use cache";
  cacheLife("hours");
  try {
    const list = await restGet<RestPost[]>(`posts?slug=${encodeURIComponent(slug)}&${EMBED}`);
    if (list.length === 0) return null;
    return toArticle(postFromRest(list[0]), list[0].content?.rendered ?? "");
  } catch (restError) {
    console.warn("Post via REST failed, trying GraphQL:", short(restError));
    const data = await wordpress.request<{ post: GqlPost | null }>(
      gql`query BlogPost($slug: ID!) { post(id: $slug, idType: SLUG) { ${GQL_FIELDS} content } }`,
      { slug }
    );
    if (!data.post) return null;
    return toArticle(postFromGraphql(data.post), data.post.content ?? "");
  }
}

// failed = true means WordPress could not be read (different from "post not found")
export async function getPost(slug: string): Promise<{ post: BlogArticle | null; failed: boolean }> {
  if (!/^[\w%-]+$/.test(slug)) return { post: null, failed: false };
  try {
    return { post: await fetchPost(slug), failed: false };
  } catch (error) {
    console.error("Could not load blog post from WordPress:", short(error));
    return { post: null, failed: true };
  }
}