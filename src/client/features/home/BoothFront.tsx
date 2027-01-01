import left from "../../assets/hero-left.webp";
import right from "../../assets/hero-right.webp";
import styles from "./BoothFront.module.css";

const SHOTS = ["first", "second", "third", "fourth"] as const;

/** The booth from outside: the curtain parts on two people, and their strip hangs from the slot. */
export function BoothFront() {
  return (
    <div
      className={styles.front}
      role="img"
      aria-label="A photobooth. Its curtain opens on two people in different rooms. Each holds up half a heart, and the halves meet where their pictures join. Their finished strip hangs beside them."
    >
      <div className={styles.window}>
        <div className={styles.pair}>
          <img src={left} width={708} height={1062} alt="" fetchPriority="high" />
          <img src={right} width={708} height={1062} alt="" fetchPriority="high" />
        </div>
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
  );
}
