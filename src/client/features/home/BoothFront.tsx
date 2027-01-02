import { RotateCcw } from "lucide-react";
import { useState } from "react";
import left from "../../assets/hero-left.webp";
import right from "../../assets/hero-right.webp";
import { IconButton } from "../../ui/index.ts";
import styles from "./BoothFront.module.css";

const SHOTS = ["first", "second", "third", "fourth"] as const;
const COUNT = [3, 2, 1] as const;

/**
 * The whole product in six seconds: the curtain parts on two rooms, they meet at the line, the booth
 * counts down and flashes, and the strip comes out. It plays once, and again when asked.
 */
export function BoothFront() {
  const [showing, setShowing] = useState(0);
  return (
    <div className={styles.front}>
      <div
        key={showing}
        className={styles.booth}
        role="img"
        aria-label="A photobooth. Its curtain opens on two people in different rooms. Their pictures slide together until each one’s half a heart meets the other’s. The booth counts down and flashes, and their finished strip comes out."
      >
        <div className={styles.window}>
          <div className={styles.pair}>
            <img src={left} width={708} height={1062} alt="" fetchPriority="high" />
            <img src={right} width={708} height={1062} alt="" fetchPriority="high" />
          </div>
          {COUNT.map((number) => (
            <span key={number} className={styles.count} data-count={number}>
              {number}
            </span>
          ))}
          <div className={styles.flash} />
          <div className={`${styles.curtain} ${styles.curtainLeft}`} />
          <div className={`${styles.curtain} ${styles.curtainRight}`} />
          <div className={styles.valance} />
        </div>
        <div className={styles.slot}>
          <div className={styles.strip}>
            {SHOTS.map((shot) => (
              <div key={shot} className={styles.shot} data-shot={shot}>
                <img src={left} width={708} height={1062} alt="" />
                <img src={right} width={708} height={1062} alt="" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.replay}>
        <IconButton
          label="Play it again"
          icon={<RotateCcw size={20} strokeWidth={1.5} aria-hidden />}
          onClick={() => setShowing(showing + 1)}
        />
      </div>
    </div>
  );
}
