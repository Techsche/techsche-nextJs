import type { Metadata } from "next";
import "../styles/brand.css";
import styles from "./portfolio.module.css";
import PortfolioGrid from "./PortfolioGrid";
import { getPortfolio } from "../../lib/portfolio";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPortfolio();
  return { title: "Portfolio", description: data?.text ?? undefined };
}

export default async function PortfolioPage() {
  const data = await getPortfolio();

  // real project photos for the floating prints, real client names for the ticker
  const withPhotos = (data?.items ?? []).filter((i) => i.image).slice(0, 2);
  const names = data ? [...new Set(data.items.map((i) => i.title))] : [];
  const loop = names.length
    ? Array.from({ length: Math.max(1, Math.ceil(12 / names.length)) }, () => names).flat()
    : [];

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>{data?.heading ?? "Portfolio"}</p>
            <h1>{data?.subheading ?? "Featured work"}</h1>
            {data?.text && <p className={styles.lead}>{data.text}</p>}
          </div>

          <div className={styles.stage} aria-hidden="true">
            {withPhotos[0]?.image && (
              <span className={`${styles.floatPic} ${styles.picA}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={withPhotos[0].image} alt="" />
              </span>
            )}
            {withPhotos[1]?.image && (
              <span className={`${styles.floatPic} ${styles.picB}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={withPhotos[1].image} alt="" />
              </span>
            )}

            <svg viewBox="0 0 420 380" className={styles.camera}>
              <g className={styles.eject}>
                <rect className={styles.paper} x="125" y="10" width="170" height="200" rx="6" />
                <rect className={styles.shot} x="138" y="23" width="144" height="144" rx="3" />
                <rect className={styles.fog} x="138" y="23" width="144" height="144" rx="3" />
              </g>
              <rect className={styles.body} x="40" y="150" width="340" height="210" rx="36" />
              <rect className={styles.band} x="40" y="196" width="340" height="6" />
              <rect className={styles.panel} x="70" y="222" width="280" height="112" rx="24" />
              <rect className={styles.flash} x="84" y="164" width="58" height="22" rx="6" />
              <circle className={styles.finderOuter} cx="338" cy="176" r="14" />
              <circle className={styles.finderInner} cx="338" cy="176" r="7" />
              <circle className={styles.lensOuter} cx="210" cy="278" r="62" />
              <circle className={styles.lensRing} cx="210" cy="278" r="52" />
              <circle className={styles.lensGlass} cx="210" cy="278" r="38" />
              <circle className={styles.lensShine} cx="196" cy="264" r="8" />
              <rect className={styles.slot} x="104" y="144" width="212" height="10" rx="5" />
            </svg>

            {data && data.items.length > 0 && (
              <div className={styles.chip}><strong>{data.items.length}</strong> projects</div>
            )}
          </div>
        </div>
      </section>

      {loop.length > 0 && (
        <div className={styles.marqueeWrap} aria-hidden="true">
          <div className={styles.marquee}>
            <div className={styles.track}>
              {[...loop, ...loop].map((name, i) => (
                <span key={i}>{name}<i>✦</i></span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className={styles.wall}>
        <section className={styles.section} aria-label="Projects">
          {data === null && (
            <p className={styles.notice} role="status">
              We couldn&apos;t load our projects right now. Please try again in a little while.
            </p>
          )}
          {data && <PortfolioGrid items={data.items} />}
        </section>
      </div>
    </main>
  );
}