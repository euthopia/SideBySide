import { lazy, Suspense } from "react";
import { artPicture } from "../../stickers/index.ts";
import styles from "./PartySign.module.css";

/** A longer name is set smaller, so its words stay whole and the sign stays on one page. */
const LONGEST_LARGE_TITLE = 18;

const QrCode = lazy(() => import("../../app/phone-handoff/QrCode.tsx"));

interface PartySignProps {
  readonly title: string;
  readonly organiser: string;
  /** What the code opens. Null while there is no party yet, and a place is kept for it. */
  readonly link: string | null;
  /** Without the instructions on a phone, where something else matters more. */
  readonly isBrief?: boolean;
}

/** The sign that stands on the table. The same one on the screen and on paper. */
export function PartySign({ title, organiser, link, isBrief = false }: PartySignProps) {
  const host = organiser || "the host";
  return (
    <div className={styles.sign} data-brief={isBrief || undefined}>
      <div className={styles.card}>
        <p className={styles.title} data-long={title.length > LONGEST_LARGE_TITLE || undefined}>
          {title || "Your party"}
        </p>
        <div className={styles.code}>
          {link ? (
            <Suspense>
              <QrCode text={link} label="A code that opens the party’s photobooth" />
            </Suspense>
          ) : (
            <p>Your code goes here</p>
          )}
        </div>
        <ol className={styles.steps}>
          <li>Scan the code</li>
          <li>Take four photos</li>
          <li>Keep your strip, and give {host} a copy</li>
        </ol>
        <p className={styles.promise}>Only {host} can see what you give. No app, no account.</p>
        <img className={styles.cake} src={artPicture("cake")} alt="" />
        <img className={styles.bow} src={artPicture("sailor-bow")} alt="" />
      </div>
    </div>
  );
}
