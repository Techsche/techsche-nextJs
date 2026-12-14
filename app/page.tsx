import { getSiteData } from "@/lib/wordpress";

type Node = { databaseId: number; title: string; uri: string };

export const instant = false;

export default async function Home() {
  const data = await getSiteData();

  return (
    <main className="p-10">
      <h1 className="text-3xl font-bold">{data.generalSettings.title}</h1>
      <p>{data.generalSettings.description}</p>

      <h2 className="mt-8 text-xl font-bold">WordPress Pages</h2>
      {data.pages.nodes.map((page: Node) => (
        <p key={page.databaseId}>{page.title} — {page.uri}</p>
      ))}

      <h2 className="mt-8 text-xl font-bold">Latest Posts</h2>
      {data.posts.nodes.map((post: Node) => (
        <p key={post.databaseId}>{post.title}</p>
      ))}
    </main>
  );
}