"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import styles from "./blog.module.css";
import type { BlogPost } from "../../lib/blog";

const PER_PAGE = 9;

export default function BlogGrid({ posts }: { posts: BlogPost[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(
    () => [...new Set(posts.flatMap((p) => p.categories))].sort(),
    [posts]
  );

  const filtered = posts.filter(
    (p) =>
      (p.title + " " + p.excerpt).toLowerCase().includes(search.trim().toLowerCase()) &&
      (!category || p.categories.includes(category))
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PER_PAGE;
  const shown = filtered.slice(start, start + PER_PAGE);

  const goTo = (n: number) => {
    setPage(n);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    topRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <div ref={topRef} className={styles.board}>
      <div className={styles.filters}>
        <div className={`${styles.filter} ${styles.search}`}>
          <label htmlFor="post-search">Search</label>
          <input id="post-search" type="search" placeholder="Search articles…" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        {categories.length > 0 && (
          <div className={styles.filter}>
            <label htmlFor="post-category">Category</label>
            <select id="post-category" value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
              <option value="">All</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        )}
      </div>

      <p className={styles.count} aria-live="polite">
        {filtered.length === 0
          ? "No articles match your search"
          : `Showing ${start + 1}–${start + shown.length} of ${filtered.length} ${
              filtered.length === 1 ? "article" : "articles"
            }`}
      </p>

      <ul className={styles.grid}>
        {shown.map((p) => (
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
              <div className={styles.meta}>
                {p.categories[0] && <span className={styles.cat}>{p.categories[0]}</span>}
                <time dateTime={p.dateIso}>{p.date}</time>
              </div>
              <h3><Link href={`/blog/${p.slug}`}>{p.title}</Link></h3>
              {p.excerpt && <p>{p.excerpt}</p>}
              <Link href={`/blog/${p.slug}`} className={styles.more}>
                Read article <span aria-hidden="true">→</span>
              </Link>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <nav className={styles.pagination} aria-label="Blog pages">
          <button type="button" className={styles.pageBtn} disabled={current === 1}
            onClick={() => goTo(current - 1)}>← Prev</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" aria-label={`Page ${n}`}
              aria-current={n === current ? "page" : undefined}
              className={`${styles.pageBtn} ${n === current ? styles.pageActive : ""}`}
              onClick={() => goTo(n)}>{n}</button>
          ))}
          <button type="button" className={styles.pageBtn} disabled={current === totalPages}
            onClick={() => goTo(current + 1)}>Next →</button>
        </nav>
      )}
    </div>
  );
}