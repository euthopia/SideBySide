import { Link } from "wouter";
import { Wordmark } from "../../art/index.ts";
import styles from "./StyleScreen.module.css";

/** The name on the door, for someone who has never been here. */
export function StudioBar() {
  return (
    <header className={styles.bar}>
      <Link href="/" aria-label="Side by Side, go to the start">
        <Wordmark className={styles.wordmark} />
      </Link>
    </header>
  );
}
