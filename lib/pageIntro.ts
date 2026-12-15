import { cacheLife } from "next/cache";
import { gql } from "graphql-request";
import { wordpress } from "./wordpress";
import { splitHeadingBlocks } from "./html";

export type PageIntro = { heading: string | null; intro: string | null };

const QUERY = gql`
  query PageIntro($uri: ID!) {
    page(id: $uri, idType: URI) {
      content
    }
  }
`;

async function fetchPageIntro(slug: string): Promise<PageIntro> {
  "use cache";
  cacheLife("hours");
  const data = await wordpress.request<{ page: { content: string } | null }>(QUERY, { uri: `/${slug}/` });
  if (!data.page?.content) throw new Error(`Page /${slug}/ has no content`);
  const first = Object.values(splitHeadingBlocks(data.page.content))[0];
  return {
    heading: first?.title ?? null,
    intro: first?.lines.find((l) => l.length > 20) ?? null,
  };
}

export async function getPageIntro(slug: "blog" | "gallery"): Promise<PageIntro | null> {
  try {
    return await fetchPageIntro(slug);
  } catch (error) {
    console.error(`Could not load the ${slug} page text from WordPress:`, error);
    return null;
  }
}