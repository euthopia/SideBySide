import { HeartMark } from "./HeartMark.tsx";
import styles from "./Wordmark.module.css";

interface WordmarkProps {
  readonly className?: string | undefined;
}

/** The product name as it appears on the prints. Set its size with `font-size`. */
export function Wordmark({ className }: WordmarkProps) {
  return (
    <span className={[styles.wordmark, className].filter(Boolean).join(" ")}>
      side by side
      <HeartMark className={styles.heart} />
    </span>
  );
}
