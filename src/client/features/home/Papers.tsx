import { FRAME_IDS } from "@shared/booth/vocabulary.ts";
import left from "../../assets/hero-left.webp";
import right from "../../assets/hero-right.webp";
import { FrameSwatch, frameDetails } from "../../strip/index.ts";
import styles from "./Papers.module.css";

const STILLS = { left, right } as const;

/** The six strips, painted by the same code that prints them. */
export default function Papers() {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways, which the keyboard has to reach.
    <ul className={styles.row} tabIndex={0} aria-label="Strip papers">
      {FRAME_IDS.map((frame) => (
        <li key={frame} className={styles.paper}>
          <FrameSwatch frame={frame} stills={STILLS} className={styles.strip} />
          <p>{frameDetails[frame].name}</p>
        </li>
      ))}
    </ul>
  );
}
