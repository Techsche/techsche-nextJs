"use client";
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import styles from "./portfolio.module.css";
import type { PortfolioItem } from "../../lib/portfolio";

const PER_PAGE = 9;

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 3D tilt + moving glare that follow the mouse (mouse only, never on touch)
function tiltMove(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse" || reduceMotion()) return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  el.style.setProperty("--ry", `${((x - 0.5) * 12).toFixed(2)}deg`);
  el.style.setProperty("--rx", `${((0.5 - y) * 12).toFixed(2)}deg`);
  el.style.setProperty("--gx", `${(x * 100).toFixed(0)}%`);
  el.style.setProperty("--gy", `${(y * 100).toFixed(0)}%`);
}
function tiltLeave(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  ["--rx", "--ry", "--gx", "--gy"].forEach((p) => el.style.removeProperty(p));
}

export default function PortfolioGrid({ items }: { items: PortfolioItem[] }) {
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((i) => {
      if (i.category) map[i.category] = (map[i.category] ?? 0) + 1;
    });
    return map;
  }, [items]);
  const categories = Object.keys(counts).sort();

  const filtered = items.filter((i) => !category || i.category === category);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PER_PAGE;
  const shown = filtered.slice(start, start + PER_PAGE);

  const choose = (c: string) => {
    setCategory(c);
    setPage(1);
  };
  const goTo = (n: number) => {
    setPage(n);
    topRef.current?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
  };

  return (
    <div ref={topRef} className={styles.board}>
      {categories.length > 0 && (
        <div className={styles.tabs} role="group" aria-label="Filter by category">
          {["", ...categories].map((c) => (
            <button key={c || "all"} type="button" aria-pressed={category === c}
              className={`${styles.tab} ${category === c ? styles.tabActive : ""}`}
              onClick={() => choose(c)}>
              {c || "All"}
              <span className={styles.tabCount}>{c ? counts[c] : items.length}</span>
            </button>
          ))}
        </div>
      )}

      <p className={styles.count} aria-live="polite">
        {filtered.length === 0
          ? "No projects found"
          : `Showing ${start + 1}–${start + shown.length} of ${filtered.length} ${
              filtered.length === 1 ? "project" : "projects"
            }`}
      </p>

      {/* key = restart the "developing" animation whenever the page or filter changes */}
      <ul key={`${category}-${current}`} className={styles.grid}>
        {shown.map((item, idx) => {
          const inner = (
            <>
              <span className={styles.tape} aria-hidden="true" />
              <div className={styles.photo}>
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className={styles.noPhoto}>{item.title.charAt(0)}</span>
                )}
                <span className={styles.glare} aria-hidden="true" />
              </div>
              <div className={styles.caption}>
                <div className={styles.top}>
                  <span className={styles.no} aria-hidden="true">
                    No. {String(start + idx + 1).padStart(2, "0")}
                  </span>
                  {item.category && <span className={styles.cat}>{item.category}</span>}
                </div>
                <h3 className={styles.name}>{item.title}</h3>
                {item.url && (
                  <span className={styles.visit}>
                    Visit project <span aria-hidden="true">→</span>
                    <span className={styles.srOnly}> (opens in a new tab)</span>
                  </span>
                )}
              </div>
            </>
          );
          return (
            <li key={item.id} className={styles.item} style={{ "--i": idx } as CSSProperties}>
              {item.url ? (
                <a className={styles.polaroid} href={item.url} target="_blank" rel="noopener noreferrer"
                  onPointerMove={tiltMove} onPointerLeave={tiltLeave}>
                  {inner}
                </a>
              ) : (
                <div className={styles.polaroid} onPointerMove={tiltMove} onPointerLeave={tiltLeave}>
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {totalPages > 1 && (
        <nav className={styles.pagination} aria-label="Portfolio pages">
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