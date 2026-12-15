import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import "../../styles/brand.css";
import styles from "../blog.module.css";
import { getPost, getPosts } from "../../../lib/blog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await getPost(slug);
  if (!post) return { title: "Article not found" };
  return {
    title: post.title,
    description: post.excerpt || undefined,
    openGraph: post.image ? { images: [post.image.url] } : undefined,
  };
}

export default function ArticlePage({ params }: Props) {
  return (
    <Suspense fallback={<p className={styles.loading}>Loading article…</p>}>
      <Article params={params} />
    </Suspense>
  );
}

async function Article({ params }: Props) {
  const { slug } = await params;
  const [{ post, failed }, all] = await Promise.all([getPost(slug), getPosts()]);

  if (failed) {
    return (
      <main className={styles.page}>
        <div className={styles.articleWrap}>
          <p className={styles.notice} role="status">
            We couldn&apos;t load this article right now. <Link href="/blog">Back to all articles</Link>.
          </p>
        </div>
      </main>
    );
  }
  if (!post) notFound();

  const more = (all ?? []).filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <main className={styles.page}>
      <header className={styles.articleHero}>
        <div className={styles.articleWrap}>
          <Link href="/blog" className={styles.back}>← All articles</Link>
          {post.categories[0] && <p className={styles.eyebrow}>{post.categories[0]}</p>}
          <h1>{post.title}</h1>
          <p className={styles.byline}>
            <time dateTime={post.dateIso}>{post.date}</time> · {post.minutes} min read
          </p>
        </div>
      </header>

      <article className={styles.articleWrap}>
        {post.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.cover} src={post.image.url} alt={post.image.alt} decoding="async" />
        )}
        <div className={styles.article} dangerouslySetInnerHTML={{ __html: post.content }} />
        <div className={styles.cta}>
          <Link href="/contact" className={styles.primaryBtn}>Contact us</Link>
        </div>
      </article>

      {more.length > 0 && (
        <section className={styles.section} aria-labelledby="more-title">
          <h2 id="more-title" className={styles.sectionTitle}>More articles</h2>
          <ul className={styles.grid}>
            {more.map((p) => (
              <li key={p.id} className={styles.card}>
                <Link href={`/blog/${p.slug}`} className={styles.thumb} tabIndex={-1} aria-hidden="true">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image.url} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className={styles.noImg}>{p.title.charAt(0)}</span>
                  )}
                </Link>
                <div className={styles.body}>
                  <div className={styles.meta}><time dateTime={p.dateIso}>{p.date}</time></div>
                  <h3><Link href={`/blog/${p.slug}`}>{p.title}</Link></h3>
                  <Link href={`/blog/${p.slug}`} className={styles.more}>
                    Read article <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}