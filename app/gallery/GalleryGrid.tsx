"use client";
import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import styles from "./gallery.module.css";
import type { GalleryImage } from "../../lib/gallery";

const STEP = 12;

// Shows the full-size photo, falls back to the smaller one if it can't be loaded
function LightboxImage({ image }: { image: GalleryImage }) {
  const [src, setSrc] = useState(image.full);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={image.alt} onError={() => setSrc(image.thumb)} />
  );
}

export default function GalleryGrid({ images }: { images: GalleryImage[] }) {
  const [visible, setVisible] = useState(STEP);
  const [current, setCurrent] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const open = (i: number) => {
    setCurrent(i);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();
  const step = (d: number) =>
    setCurrent((c) => (c === null ? c : (c + d + images.length) % images.length));

  const onKey = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  };
  const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) close();
  };

  const shown = images.slice(0, visible);
  const active = current === null ? null : images[current];

  return (
    <div>
      <p className={styles.count} aria-live="polite">
        Showing {shown.length} of {images.length} photos
      </p>

      <ul className={styles.masonry}>
        {shown.map((img, i) => (
          <li key={img.id}>
            <button type="button" className={styles.tile} onClick={() => open(i)}
              aria-label={`Open photo ${i + 1} of ${images.length}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.thumb} alt={img.alt} loading="lazy" decoding="async" />
              <span className={styles.zoom} aria-hidden="true">+</span>
            </button>
          </li>
        ))}
      </ul>

      {visible < images.length && (
        <div className={styles.moreWrap}>
          <button type="button" className={styles.moreBtn} onClick={() => setVisible((v) => v + STEP)}>
            Load more photos
          </button>
        </div>
      )}

      <dialog ref={dialogRef} className={styles.lightbox} aria-label="Photo viewer"
        onClose={() => setCurrent(null)} onKeyDown={onKey} onClick={onBackdrop}>
        {active && (
          <div className={styles.stage}>
            <LightboxImage key={active.id} image={active} />
            <button type="button" className={`${styles.ctrl} ${styles.closeBtn}`} onClick={close}
              aria-label="Close">×</button>
            {images.length > 1 && (
              <>
                <button type="button" className={`${styles.ctrl} ${styles.prevBtn}`}
                  onClick={() => step(-1)} aria-label="Previous photo">←</button>
                <button type="button" className={`${styles.ctrl} ${styles.nextBtn}`}
                  onClick={() => step(1)} aria-label="Next photo">→</button>
              </>
            )}
            <p className={styles.counter}>{(current ?? 0) + 1} / {images.length}</p>
          </div>
        )}
      </dialog>
    </div>
  );
}