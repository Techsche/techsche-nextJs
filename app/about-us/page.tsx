import type { Metadata, } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import "../styles/brand.css";
import styles from "./about.module.css";
import TeamGrid from "./TeamGrid";
import { getAbout } from "../../lib/about";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getAbout();
  return { title: "About Us", description: data?.intro ?? undefined };
}

export default async function AboutPage() {
  const data = await getAbout();

  // up to 6 faces for the orbiting hero, spread evenly across the team
  const withPhotos = data?.team.filter((m) => m.image) ?? [];
  const count = Math.min(6, withPhotos.length);
  const faces = Array.from({ length: count }, (_, i) => withPhotos[Math.floor((i * withPhotos.length) / count)]);

  const words = data?.expertise ?? [];
  const wordLoop = words.length
    ? Array.from({ length: Math.max(1, Math.ceil(10 / words.length)) }, () => words).flat()
    : [];

  const logos = data?.logos ?? [];
  const rowA = logos.filter((_, i) => i % 2 === 0);
  const rowB = logos.filter((_, i) => i % 2 === 1);

  return (
    <main className={styles.page}>
      {/* ---------- Hero ---------- */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            {data?.eyebrow && <p className={styles.eyebrow}>{data.eyebrow}</p>}
            <h1>{data?.heading ?? "About us"}</h1>
            {data?.intro && <p className={styles.lead}>{data.intro}</p>}
          </div>

          {faces.length > 0 && (
            <div className={styles.orbitWrap} aria-hidden="true">
              <span className={styles.ringDash} />
              <div className={styles.orbit}>
                {faces.map((m, i) => (
                  <span key={m.id} className={styles.slot}
                    style={{ "--a": `${i * (360 / faces.length)}deg` } as CSSProperties}>
                    <span className={styles.face}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.image!} alt="" />
                    </span>
                  </span>
                ))}
              </div>
              <div className={styles.core}>
                <strong>{data!.team.length}</strong>
                <span>team members</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {data === null && (
        <section className={styles.section}>
          <p className={styles.notice} role="status">
            We couldn&apos;t load this page right now. Please try again in a little while.
          </p>
        </section>
      )}

      {/* ---------- Team ---------- */}
      {data && data.team.length > 0 && (
        <section className={styles.section} aria-labelledby="team-title">
          <p className={styles.label}><i>/</i> The team</p>
          <h2 id="team-title" className={styles.title}>Our team</h2>
          <TeamGrid members={data.team} />
        </section>
      )}

      {/* ---------- Approach ---------- */}
      {data?.approach && data.approach.points.length > 0 && (
        <section className={`${styles.section} ${styles.split}`} aria-labelledby="approach-title">
          <div className={styles.sticky}>
            <p className={styles.label}><i>/</i> {data.approach.label}</p>
            <h2 id="approach-title" className={styles.title}>{data.approach.title}</h2>
          </div>
          <ol className={styles.steps}>
            {data.approach.points.map((p, i) => (
              <li key={i}>
                <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
                <p>{p}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ---------- Expertise ticker ---------- */}
      {wordLoop.length > 0 && (
        <div className={styles.tickerWrap}>
          <div className={styles.ticker} aria-hidden="true">
            <div className={styles.track}>
              {[...wordLoop, ...wordLoop].map((w, i) => (
                <span key={i}>{w}<i>✦</i></span>
              ))}
            </div>
          </div>
          <ul className={styles.srOnly}>{words.map((w) => <li key={w}>{w}</li>)}</ul>
          {data && data.expertiseLinks.length > 0 && (
            <div className={styles.linkRow}>
              {data.expertiseLinks.map((l) => (
                <a key={l.url} href={l.url} className={styles.pill}>
                  {l.label} <span aria-hidden="true">→</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------- Why us ---------- */}
      {data?.emphasis && data.emphasis.points.length > 0 && (
        <section className={`${styles.section} ${styles.split}`} aria-labelledby="why-title">
          <div className={styles.sticky}>
            <p className={styles.label}><i>/</i> {data.emphasis.label}</p>
            <h2 id="why-title" className={styles.title}>{data.emphasis.title}</h2>
          </div>
          <ul className={styles.checks}>
            {data.emphasis.points.map((p, i) => (
              <li key={i}><span className={styles.tick} aria-hidden="true">✓</span><p>{p}</p></li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Client logos ---------- */}
      {logos.length > 0 && (
        <section className={styles.logos} aria-label="Our clients">
          {[rowA, rowB].map((row, r) => (
            <div key={r} className={styles.logoRow}>
              <div className={`${styles.logoTrack} ${r === 1 ? styles.reverse : ""}`}>
                {[0, 1].map((copy) => (
                  <div key={copy} className={styles.logoSet} aria-hidden={copy === 1 ? true : undefined}>
                    {row.map((l) => (
                      <span key={`${copy}-${l.src}`} className={styles.logo}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={l.src} alt={copy === 1 ? "" : l.alt} loading="lazy" decoding="async" />
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* ---------- Closing call to action ---------- */}
      <section className={styles.cta}>
        <h2>{data?.closing ?? "Let’s make it happen."}</h2>
        <div className={styles.ctaRow}>
          <Link href="/contact" className={styles.primaryBtn}>Contact us</Link>
          <Link href="/career" className={styles.ghostBtn}>Join our team</Link>
        </div>
      </section>
    </main>
  );
}