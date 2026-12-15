"use client";
import { useMemo, useState, type CSSProperties } from "react";
import styles from "./about.module.css";
import type { TeamMember } from "../../lib/about";

const initials = (name: string) =>
  name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export default function TeamGrid({ members }: { members: TeamMember[] }) {
  const [group, setGroup] = useState("");

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    members.forEach((m) => { map[m.group] = (map[m.group] ?? 0) + 1; });
    return map;
  }, [members]);
  const groups = Object.keys(counts);

  const shown = members.filter((m) => !group || m.group === group);

  return (
    <div>
      {groups.length > 1 && (
        <div className={styles.tabs} role="group" aria-label="Filter the team by department">
          {["", ...groups].map((g) => (
            <button key={g || "all"} type="button" aria-pressed={group === g}
              className={`${styles.tab} ${group === g ? styles.tabActive : ""}`}
              onClick={() => setGroup(g)}>
              {g || "Everyone"}
              <span className={styles.tabCount}>{g ? counts[g] : members.length}</span>
            </button>
          ))}
        </div>
      )}

      {/* key = replay the entrance animation whenever the filter changes */}
      <ul key={group} className={styles.team}>
        {shown.map((m, i) => (
          <li key={m.id}
            className={`${styles.member} ${m.group === "Leadership" ? styles.featured : ""}`}
            style={{ "--i": Math.min(i, 12) } as CSSProperties}>
            <div className={styles.arch}>
              {m.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.image} alt="" loading="lazy" decoding="async" />
              ) : (
                <span className={styles.initials}>{initials(m.name)}</span>
              )}
            </div>
            <div className={styles.info}>
              <h3>{m.name}</h3>
              <p>{m.role}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}