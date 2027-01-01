import styles from "./EnvironmentBadge.module.css";

/** Tells testers which test site and release they are on. Production never shows it. */
export function EnvironmentBadge() {
  if (import.meta.env.PROD && import.meta.env.MODE !== "production") {
    return (
      <small className={styles.badge}>
        {import.meta.env.MODE.toUpperCase()} {__RELEASE__}
      </small>
    );
  }
  return null;
}
