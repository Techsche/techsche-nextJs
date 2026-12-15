import type { Metadata } from "next";
import "../styles/brand.css";
import styles from "./gallery.module.css";
import GalleryGrid from "./GalleryGrid";
import { getGallery } from "../../lib/gallery";
import { getPageIntro } from "../../lib/pageIntro";

export async function generateMetadata(): Promise<Metadata> {
  const intro = await getPageIntro("gallery");
  return { title: "Gallery", description: intro?.intro ?? undefined };
}

export default async function GalleryPage() {
  const [images, intro] = await Promise.all([getGallery(), getPageIntro("gallery")]);

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>Gallery</p>
            <h1>{intro?.heading ?? "Our gallery"}</h1>
            {intro?.intro && <p className={styles.lead}>{intro.intro}</p>}
          </div>
          <div className={styles.mosaic} aria-hidden="true">
            <i /><i /><i /><i />
            {images && images.length > 0 && (
              <div className={styles.chip}><strong>{images.length}</strong> photos</div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.section} aria-label="Photos">
        {images === null && (
          <p className={styles.notice} role="status">
            We couldn&apos;t load the gallery right now. Please try again in a little while.
          </p>
        )}
        {images && images.length === 0 && (
          <p className={styles.notice} role="status">No photos were found in the gallery.</p>
        )}
        {images && images.length > 0 && <GalleryGrid images={images} />}
      </section>
    </main>
  );
}