import type { Metadata } from "next";
import Link from "next/link";
import "../styles/brand.css";
import styles from "./faq.module.css";
import FaqList from "./FaqList";
import { getFaq } from "../../lib/faq";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getFaq();
  return { title: data?.heading ?? "FAQ", description: data?.intro ?? undefined };
}

export default async function FaqPage() {
  const data = await getFaq();

  // FAQ markup that search engines understand
  const jsonLd = data && {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: data.items.map((it) => ({
      "@type": "Question",
      name: it.question,
      acceptedAnswer: { "@type": "Answer", text: it.answer.join(" ") },
    })),
  };

  return (
    <main className={styles.page}>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      )}

      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>{data?.eyebrow ?? "FAQ"}</p>
            <h1>{data?.heading ?? "Frequently asked questions"}</h1>
            {data?.intro && <p className={styles.lead}>{data.intro}</p>}
          </div>

          <div className={styles.chat} aria-hidden="true">
            <span className={`${styles.bubble} ${styles.q1}`}><i /><i /></span>
            <span className={`${styles.bubble} ${styles.a1}`}><i /><i /><i /></span>
            <span className={`${styles.bubble} ${styles.q2}`}><i /></span>
            <span className={styles.mark}>?</span>
            {data && (
              <div className={styles.chip}>
                <strong>{data.items.length}</strong> questions answered
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.section} aria-label="Questions and answers">
        {data === null && (
          <p className={styles.notice} role="status">
            We couldn&apos;t load the questions right now. Please try again in a little while.
          </p>
        )}
        {data && (
          <div className={styles.layout}>
            <aside className={styles.aside}>
              <div className={styles.help}>
                {data.kicker && <p className={styles.kicker}>{data.kicker}</p>}
                <h2>{data.ctaTitle ?? "Contact us now"}</h2>
                {data.ctaText && <p>{data.ctaText}</p>}
                <Link href="/contact" className={styles.primaryBtn}>Contact us</Link>
              </div>
            </aside>
            <div className={styles.listWrap}>
              <FaqList items={data.items} />
            </div>
          </div>
        )}
      </section>
    </main>
  );
}