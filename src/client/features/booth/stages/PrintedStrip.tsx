import type { PrintFormat } from "../hooks/useKeepsake.ts";
import styles from "./PrintedStrip.module.css";

interface PrintedStripProps {
  readonly url: string;
  readonly alt: string;
  readonly format: PrintFormat;
}

/** The finished print lying on the table. A plain image, so it can also be held to save. */
export function PrintedStrip({ url, alt, format }: PrintedStripProps) {
  return (
    <div className={styles.rest}>
      <img className={styles[format]} src={url} alt={alt} />
    </div>
  );
}
