import styles from "./ReconnectingBanner.module.css";

export function ReconnectingBanner() {
  return (
    <p className={styles.banner} role="status">
      Reconnecting. Nothing is lost.
    </p>
  );
}
