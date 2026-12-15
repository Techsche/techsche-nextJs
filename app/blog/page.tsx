import type { Metadata } from "next";
import "../styles/brand.css";
import styles from "./blog.module.css";
import BlogGrid from "./BlogGrid";
import { getPosts } from "../../lib/blog";
import { getPageIntro } from "../../lib/pageIntro";

export async function generateMetadata(): Promise<Metadata> {
  const intro = await getPageIntro("blog");
  return { title: "Blog", description: intro?.intro ?? undefined };
}

export default async function BlogPage() {
  const [posts, intro] = await Promise.all([getPosts(), getPageIntro("blog")]);

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>Blog</p>
            <h1>{intro?.heading ?? "Our blog"}</h1>
            {intro?.intro && <p className={styles.lead}>{intro.intro}</p>}
          </div>
          <div className={styles.art} aria-hidden="true">
            <span /><span /><span />
            {posts && posts.length > 0 && (
              <div className={styles.chip}><strong>{posts.length}</strong> articles</div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.section} aria-label="Articles">
        {posts === null && (
          <p className={styles.notice} role="status">
            We couldn&apos;t load the articles right now. Please try again in a little while.
          </p>
        )}
        {posts && posts.length === 0 && (
          <p className={styles.notice} role="status">No articles have been published yet.</p>
        )}
        {posts && posts.length > 0 && <BlogGrid posts={posts} />}
      </section>
    </main>
  );
}