import styles from "./PrintedStrip.module.css";

interface PrintedStripProps {
  readonly url: string;
  readonly alt: string;
  /** A sheet is two strips wide. */
  readonly wide: boolean;
}

/** The finished print lying on the table. A plain image, so it can also be held to save. */
export function PrintedStrip({ url, alt, wide }: PrintedStripProps) {
  return (
    <div className={styles.rest}>
      <img
        className={wide ? styles.sheet : styles.strip}
        src={url}
        alt={alt}
        width={wide ? 2160 : 1080}
        height={3240}
      />
    </div>
  );
}
