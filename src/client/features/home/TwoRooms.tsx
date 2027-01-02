import "@fontsource/reenie-beanie/400.css";
import type { CSSProperties } from "react";
import { Link } from "wouter";
import styles from "./TwoRooms.module.css";
import { useMeeting } from "./useMeeting.ts";

const SHOTS = ["first", "second", "third", "fourth"] as const;

const today = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format();

/**
 * The whole idea, in your hands: two people in two rooms whose pictures meet at the seam. Pull them
 * apart and let go, and the booth flashes, changes its film and prints.
 */
export function TwoRooms() {
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { apart, held, look, prints, handlers } = useMeeting(isStill);
  const place = { "--apart": apart } as CSSProperties;

  return (
    <>
      <div className={styles.rooms} data-held={held || undefined} style={place}>
        <div
          className={styles.halves}
          role="img"
          aria-label="Two people in different rooms. Each holds up half a heart, and the halves meet where their pictures join."
          {...handlers}
        >
          <div className={styles.half}>
            <img
              src={look.left}
              width={708}
              height={1062}
              alt=""
              fetchPriority="high"
              draggable={false}
            />
          </div>
          <div className={styles.half}>
            <img
              src={look.right}
              width={708}
              height={1062}
              alt=""
              fetchPriority="high"
              draggable={false}
            />
          </div>
        </div>
        {prints > 0 && <div key={`flash ${prints}`} className={styles.flash} aria-hidden />}
      </div>
      {prints > 0 && (
        <div className={styles.slot}>
          <Link
            key={`strip ${prints}`}
            href="/studio"
            className={styles.strip}
            aria-label="Try the films and papers"
          >
            {SHOTS.map((shot) => (
              <div key={shot} className={styles.shot} data-shot={shot}>
                <img src={look.left} alt="" />
                <img src={look.right} alt="" />
              </div>
            ))}
            <p>
              {today}
              <br />
              {look.name}
            </p>
          </Link>
        </div>
      )}
    </>
  );
}
