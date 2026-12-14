import type { Metadata } from "next";
import "../styles/brand.css";
import styles from "./contact.module.css";
import ContactForm from "./ContactForm";
import { getContactPage } from "../../lib/contact";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getContactPage();
  return {
    title: data?.title ?? "Contact",
    description: data?.intro ?? undefined,
  };
}

const Icon = ({ d }: { d: string }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const ICONS = {
  pin: "M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  phone:
    "M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm18 2-10 7L2 6",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
};

export default async function ContactPage() {
  const data = await getContactPage();
  const mapLink = data?.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.address)}`
    : null;

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>Contact</p>
            <h1>{data?.heading ?? "Get in touch"}</h1>
            {data?.intro && <p className={styles.lead}>{data.intro}</p>}
            <div className={styles.heroActions}>
              <a href="#enquiry" className={styles.primaryBtn}>
                Send an enquiry
              </a>
              {mapLink && (
                <a
                  href={mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.ghostBtn}
                >
                  Get directions
                </a>
              )}
            </div>
          </div>

          <div className={styles.mapArt} aria-hidden="true">
            <svg viewBox="0 0 480 360" className={styles.mapSvg}>
              <rect className={styles.mapBg} width="480" height="360" rx="28" />
              <rect
                className={styles.block}
                x="24"
                y="24"
                width="110"
                height="80"
                rx="10"
              />
              <rect
                className={styles.block}
                x="166"
                y="24"
                width="140"
                height="80"
                rx="10"
              />
              <rect
                className={styles.block}
                x="346"
                y="24"
                width="110"
                height="80"
                rx="10"
              />
              <rect
                className={styles.block}
                x="24"
                y="136"
                width="110"
                height="100"
                rx="10"
              />
              <rect
                className={styles.block}
                x="166"
                y="136"
                width="140"
                height="100"
                rx="10"
              />
              <rect
                className={styles.block}
                x="346"
                y="136"
                width="110"
                height="100"
                rx="10"
              />
              <rect
                className={styles.block}
                x="24"
                y="268"
                width="110"
                height="68"
                rx="10"
              />
              <rect
                className={styles.block}
                x="166"
                y="268"
                width="140"
                height="68"
                rx="10"
              />
              <rect
                className={styles.block}
                x="346"
                y="268"
                width="110"
                height="68"
                rx="10"
              />
              <path
                className={styles.route}
                d="M60 300 C 150 300, 140 200, 240 200 S 330 190, 330 160"
              />
              <circle className={styles.startDot} cx="60" cy="300" r="9" />
              <circle className={styles.ring} cx="330" cy="160" r="16" />
              <circle
                className={`${styles.ring} ${styles.ringLate}`}
                cx="330"
                cy="160"
                r="16"
              />
              <path
                className={styles.pin}
                d="M330 160 C 330 160 298 128 298 102 a32 32 0 0 1 64 0 C 362 128 330 160 330 160 z"
              />
              <circle className={styles.pinHole} cx="330" cy="102" r="12" />
            </svg>
            {data?.address && <div className={styles.chip}>{data.address}</div>}
          </div>
        </div>
      </section>
      <section className={styles.grid}>
        <aside className={styles.info} aria-label="Contact details">
          {!data && (
            <p className={styles.notice} role="status">
              Our contact details could not be loaded right now. Please use the
              form.
            </p>
          )}
          {data?.address && (
            <article className={styles.card}>
              <span className={styles.icon}>
                <Icon d={ICONS.pin} />
              </span>
              <div>
                <h2>Address</h2>
                <p>{data.address}</p>
                {mapLink && (
                  <a href={mapLink} target="_blank" rel="noopener noreferrer">
                    Open in Maps →
                  </a>
                )}
              </div>
            </article>
          )}
          {data?.phone && (
            <article className={styles.card}>
              <span className={styles.icon}>
                <Icon d={ICONS.phone} />
              </span>
              <div>
                <h2>Phone</h2>
                <a href={`tel:${data.phone.replace(/[^+\d]/g, "")}`}>
                  {data.phone}
                </a>
              </div>
            </article>
          )}
          {data?.email && (
            <article className={styles.card}>
              <span className={styles.icon}>
                <Icon d={ICONS.mail} />
              </span>
              <div>
                <h2>Email</h2>
                <a href={`mailto:${data.email}`}>{data.email}</a>
              </div>
            </article>
          )}
          {data && data.hours.length > 0 && (
            <article className={styles.card}>
              <span className={styles.icon}>
                <Icon d={ICONS.clock} />
              </span>
              <div>
                <h2>Business hours</h2>
                {data.hours.map((h) => (
                  <p key={h}>{h}</p>
                ))}
              </div>
            </article>
          )}
          {data && data.socials.length > 0 && (
            <div className={styles.socials}>
              {data.socials.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {s.name}
                </a>
              ))}
            </div>
          )}
        </aside>

        <div className={styles.formCard} id="enquiry">
          <h2>Send us an enquiry</h2>
          <ContactForm />
        </div>
      </section>
      {data?.address && (
        <section className={styles.mapSection} aria-label="Our location">
          <iframe
            className={styles.map}
            title="Techsche office location on Google Maps"
            src={`https://www.google.com/maps?q=${encodeURIComponent("Techsche Pvt Ltd, " + data.address)}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </section>
      )}
    </main>
  );
}
