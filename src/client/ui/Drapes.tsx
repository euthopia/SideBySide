import styles from "./Drapes.module.css";

/** Velvet that draws back to the sides once and hangs there. Anything wider than the opening slips behind it. */
export function Drapes() {
  return (
    <>
      <span className={`${styles.cloth} ${styles.left}`} aria-hidden />
      <span className={`${styles.cloth} ${styles.right}`} aria-hidden />
    </>
  );
}
