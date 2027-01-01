import left from "../../assets/hero-left.webp";
import right from "../../assets/hero-right.webp";
import styles from "./TapedPhoto.module.css";

/** Two prints from two rooms, joined at the seam with a piece of tape. */
export function TapedPhoto() {
  return (
    <div
      className={styles.photo}
      role="img"
      aria-label="Two people in different rooms, one in warm sunlight and one by a grey window. Each holds up half a heart, and the halves meet where their photos join."
    >
      <img
        className={styles.left}
        src={left}
        width={708}
        height={1062}
        alt=""
        fetchPriority="high"
      />
      <img
        className={styles.right}
        src={right}
        width={708}
        height={1062}
        alt=""
        fetchPriority="high"
      />
      <span className={styles.tape} />
    </div>
  );
}
