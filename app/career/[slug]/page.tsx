import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import "../../styles/brand.css";
import styles from "./job.module.css";
import ApplyForm from "./ApplyForm";
import { getJob, WORDPRESS_ORIGIN } from "../../../lib/job";
import { getCareerPage } from "../../../lib/career";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { job } = await getJob(slug);
  if (!job) return { title: "Job not found" };
  return { title: job.title, description: job.description ?? undefined };
}

export default function JobPage({ params }: Props) {
  return (
    <Suspense fallback={<p className={styles.loading}>Loading job…</p>}>
      <JobContent params={params} />
    </Suspense>
  );
}

async function JobContent({ params }: Props) {
  const { slug } = await params;
  const [{ job, failed }, career] = await Promise.all([getJob(slug), getCareerPage()]);

  if (failed) {
    return (
      <main className={styles.page}>
        <div className={styles.wrap}>
          <p className={styles.notice} role="status">
            We couldn&apos;t load this job right now.{" "}
            <a href={`${WORDPRESS_ORIGIN}/jobs/${slug}/`}>View it on our website</a> or{" "}
            <Link href="/career">go back to all openings</Link>.
          </p>
        </div>
      </main>
    );
  }
  if (!job) notFound();

  const posted = job.postedAt
    ? new Date(job.postedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : null;
  const overview = [
    ["Category", job.category],
    ["Job type", job.type],
    ["Location", job.location],
    ["Posted", posted],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.wrap}>
          <Link href="/career" className={styles.back}>← All openings</Link>
          {job.category && <p className={styles.eyebrow}>{job.category}</p>}
          <h1>{job.title}</h1>
          <div className={styles.tags}>
            {[job.type, job.location].filter(Boolean).map((t) => <span key={t}>{t}</span>)}
            {posted && <span className={styles.plain}>Posted {posted}</span>}
          </div>
          <a href="#apply" className={styles.primaryBtn}>Apply now</a>
        </div>
      </section>

      <div className={`${styles.wrap} ${styles.layout}`}>
        <article className={styles.content}>
          {job.sections.length === 0 && job.description && (
            <section className={styles.block}><p>{job.description}</p></section>
          )}
          {job.sections.map((s, i) => (
            <section key={i} className={styles.block}>
              {s.heading && <h2>{s.heading}</h2>}
              {s.paragraphs.map((p, j) => <p key={j}>{p}</p>)}
              {s.bullets.length > 0 && (
                <ul>{s.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
              )}
            </section>
          ))}
        </article>

        <aside className={styles.side} aria-label="Job overview">
          {overview.length > 0 && (
            <div className={styles.sideCard}>
              <h2>Job overview</h2>
              <dl>
                {overview.map(([label, value]) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
            </div>
          )}
          {(career?.phone || career?.email) && (
            <div className={styles.sideCard}>
              <h2>Hiring team</h2>
              {career.phone && (
                <a href={`tel:${career.phone.replace(/[^+\d]/g, "")}`}>{career.phone}</a>
              )}
              {career.email && <a href={`mailto:${career.email}`}>{career.email}</a>}
            </div>
          )}
        </aside>
      </div>

      <section id="apply" className={`${styles.wrap} ${styles.applySection}`} aria-labelledby="apply-title">
        <div className={styles.formCard}>
          <h2 id="apply-title">Apply for this position</h2>
          <ApplyForm jobTitle={job.title} jobSlug={job.slug} fallbackEmail={career?.email ?? null} />
        </div>
      </section>
    </main>
  );
}