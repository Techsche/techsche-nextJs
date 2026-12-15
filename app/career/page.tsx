import type { Metadata } from "next";
import "../styles/brand.css";
import styles from "./career.module.css";
import JobBoard from "./JobBoard";
import { getCareerPage, getJobs, WORDPRESS_CAREER_URL } from "../../lib/career";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getCareerPage();
  return { title: data?.title ?? "Career", description: data?.intro ?? undefined };
}

const nodes = [
  [90, 90], [210, 56], [335, 108], [405, 225], [285, 268], [145, 232],
];

export default async function CareerPage() {
  const [data, jobs] = await Promise.all([getCareerPage(), getJobs()]);

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>Careers</p>
            <h1>{data?.heading ?? "Join our team"}</h1>
            {data?.intro && <p className={styles.lead}>{data.intro}</p>}
            <div className={styles.heroActions}>
              <a href="#positions" className={styles.primaryBtn}>View open positions</a>
              {data?.email && (
                <a href={`mailto:${data.email}`} className={styles.ghostBtn}>Send your resume</a>
              )}
            </div>
          </div>

          <div className={styles.art} aria-hidden="true">
            <svg viewBox="0 0 480 330" className={styles.artSvg}>
              <rect className={styles.artBg} width="480" height="330" rx="28" />
              {nodes.map(([x, y]) => (
                <line key={`l${x}`} className={styles.link} x1="240" y1="165" x2={x} y2={y} />
              ))}
              {nodes.map(([x, y]) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                  <circle className={styles.node} r="26" />
                  <circle className={styles.person} cy="-5" r="6" />
                  <path className={styles.person} d="M-12 12 a12 10 0 0 1 24 0 z" />
                </g>
              ))}
              <circle className={styles.ring} cx="240" cy="165" r="34" />
              <circle className={`${styles.ring} ${styles.ringLate}`} cx="240" cy="165" r="34" />
              <circle className={styles.hub} cx="240" cy="165" r="34" />
              <path className={styles.plus} d="M240 149v32M224 165h32" />
            </svg>
            {jobs && jobs.length > 0 && (
              <div className={styles.chip}>
                <strong>{jobs.length}</strong> open {jobs.length === 1 ? "position" : "positions"}
              </div>
            )}
          </div>
        </div>
      </section>
       {(data?.phone || data?.email) && (
        <section className={styles.contactSection} aria-label="Hiring team contacts">
          {data.phone && (
            <a className={styles.contactCard} href={`tel:${data.phone.replace(/[^+\d]/g, "")}`}>
              <span className={styles.cIcon}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
              </span>
              <span>
                <small>{data.phoneLabel ?? "Phone"}</small>
                <strong>{data.phone}</strong>
              </span>
            </a>
          )}
          {data.email && (
            <a className={styles.contactCard} href={`mailto:${data.email}`}>
              <span className={styles.cIcon}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm18 2-10 7L2 6" /></svg>
              </span>
              <span>
                <small>{data.emailLabel ?? "Email"}</small>
                <strong>{data.email}</strong>
              </span>
            </a>
          )}
        </section>
      )}

      <section id="positions" className={styles.section} aria-labelledby="positions-title">
        <h2 id="positions-title" className={styles.sectionTitle}>Open positions</h2>
        {jobs === null && (
          <p className={styles.notice} role="status">
            We couldn&apos;t load the job list right now.{" "}
            <a href={WORDPRESS_CAREER_URL}>See current openings on our website</a>.
          </p>
        )}
        {jobs && jobs.length === 0 && (
          <p className={styles.notice} role="status">
            There are no open positions listed right now.
            {data?.email && <> You can still send your resume to <a href={`mailto:${data.email}`}>{data.email}</a>.</>}
          </p>
        )}
        {jobs && jobs.length > 0 && <JobBoard jobs={jobs} />}
      </section>

     
    </main>
  );
}