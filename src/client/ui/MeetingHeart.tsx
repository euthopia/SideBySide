import { HEART_BOX, HEART_STROKES } from "../art/heart.ts";
import styles from "./MeetingHeart.module.css";

/** Two halves of a heart that keep finding each other. The one way the app says "a moment". */
export function MeetingHeart() {
  return (
    <svg
      className={styles.heart}
      viewBox={`-20 0 ${HEART_BOX.width + 40} ${HEART_BOX.height}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {HEART_STROKES.map((stroke) => (
        <path key={stroke} d={stroke} />
      ))}
    </svg>
  );
}
