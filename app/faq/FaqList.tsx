"use client";
import { useId, useState } from "react";
import styles from "./faq.module.css";
import type { FaqItem } from "../../lib/faq";

export default function FaqList({ items }: { items: FaqItem[] }) {
  const base = useId();
  const [open, setOpen] = useState<number | null>(0);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = items
    .map((item, n) => ({ item, n }))
    .filter(({ item }) => !q || (item.question + " " + item.answer.join(" ")).toLowerCase().includes(q));

  return (
    <div>
      {items.length > 6 && (
        <div className={styles.search}>
          <label htmlFor={`${base}-search`}>Search the questions</label>
          <input id={`${base}-search`} type="search" value={query}
            onChange={(e) => setQuery(e.target.value)} placeholder="Type a keyword…" />
        </div>
      )}

      {shown.length === 0 && <p className={styles.empty} role="status">No questions match your search.</p>}

      <ul className={styles.list}>
        {shown.map(({ item, n }) => {
          const isOpen = open === n;
          const buttonId = `${base}-q-${n}`;
          const panelId = `${base}-a-${n}`;
          return (
            <li key={item.id} className={`${styles.item} ${isOpen ? styles.open : ""}`}>
              <h3>
                <button id={buttonId} type="button" className={styles.question}
                  aria-expanded={isOpen} aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : n)}>
                  <span className={styles.num}>{String(n + 1).padStart(2, "0")}</span>
                  <span className={styles.qText}>{item.question}</span>
                  <span className={styles.icon} aria-hidden="true" />
                </button>
              </h3>
              <div id={panelId} role="region" aria-labelledby={buttonId} className={styles.panel}>
                <div className={styles.panelInner}>
                  <div className={styles.reply}>
                    <span className={styles.avatar} aria-hidden="true">T</span>
                    <div className={styles.bubbleText}>
                      {item.answer.map((p, i) => <p key={i}>{p}</p>)}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}