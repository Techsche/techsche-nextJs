"use client";
import { useMemo, useRef, useState } from "react";
import styles from "./career.module.css";
import type { Job } from "../../lib/career";
import Link from "next/link";

const jobSlug = (url: string) => url.replace(/\/+$/, "").split("/").pop() ?? "";
const PER_PAGE = 9;
const unique = (values: string[]) => [...new Set(values)].sort();

export default function JobBoard({ jobs }: { jobs: Job[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("");
  const [location, setLocation] = useState("");
  const [page, setPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(
    () => unique(jobs.flatMap((j) => j.categories)),
    [jobs],
  );
  const types = useMemo(() => unique(jobs.flatMap((j) => j.types)), [jobs]);
  const locations = useMemo(
    () => unique(jobs.flatMap((j) => j.locations)),
    [jobs],
  );

  const filtered = jobs.filter(
    (j) =>
      j.title.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!category || j.categories.includes(category)) &&
      (!type || j.types.includes(type)) &&
      (!location || j.locations.includes(location)),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PER_PAGE;
  const shown = filtered.slice(start, start + PER_PAGE);

  // Any filter change goes back to page 1
  const onFilter = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(1);
  };

  const goTo = (n: number) => {
    setPage(n);
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    topRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  };

  const select = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
    options: string[],
  ) =>
    options.length > 0 && (
      <div className={styles.filter}>
        <label htmlFor={id}>{label}</label>
        <select id={id} value={value} onChange={(e) => set(e.target.value)}>
          <option value="">All</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>
    );

  return (
    <div ref={topRef} className={styles.board}>
      <div className={styles.filters}>
        <div className={`${styles.filter} ${styles.search}`}>
          <label htmlFor="job-search">Search</label>
          <input
            id="job-search"
            type="search"
            placeholder="Job title…"
            value={search}
            onChange={(e) => onFilter(setSearch)(e.target.value)}
          />
        </div>
        {select(
          "job-category",
          "Category",
          category,
          onFilter(setCategory),
          categories,
        )}
        {select("job-type", "Job type", type, onFilter(setType), types)}
        {select(
          "job-location",
          "Location",
          location,
          onFilter(setLocation),
          locations,
        )}
      </div>

      <p className={styles.count} aria-live="polite">
        {filtered.length === 0
          ? "No positions match your search"
          : `Showing ${start + 1}–${start + shown.length} of ${filtered.length} ${
              filtered.length === 1 ? "position" : "positions"
            }`}
      </p>

      <ul className={styles.jobGrid}>
        {shown.map((job) => (
          <li key={job.id} className={styles.job}>
            <h3>{job.title}</h3>
            <div className={styles.tags}>
              {[
                ...job.categories,
                ...job.types,
                ...job.locations,
                ...job.tags,
              ].map((t, i) => (
                <span key={`${i}-${t}`}>{t}</span>
              ))}
            </div>
            <Link href={`/career/${jobSlug(job.url)}`} className={styles.more}>
              More details <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <nav className={styles.pagination} aria-label="Job listings pages">
          <button
            type="button"
            className={styles.pageBtn}
            disabled={current === 1}
            onClick={() => goTo(current - 1)}
          >
            ← Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={`${styles.pageBtn} ${n === current ? styles.pageActive : ""}`}
              aria-current={n === current ? "page" : undefined}
              aria-label={`Page ${n}`}
              onClick={() => goTo(n)}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className={styles.pageBtn}
            disabled={current === totalPages}
            onClick={() => goTo(current + 1)}
          >
            Next →
          </button>
        </nav>
      )}
    </div>
  );
}
