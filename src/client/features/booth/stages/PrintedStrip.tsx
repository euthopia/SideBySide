import type { PrintFormat } from "../hooks/useKeepsake.ts";
import { useReducedMotion } from "../hooks/useMediaQuery.ts";
import styles from "./PrintedStrip.module.css";

interface PrintedStripProps {
  readonly url: string;
  readonly alt: string;
  readonly format: PrintFormat;
}

/** The finished print lying on the table. Plain media, so it can also be held to save. */
export function PrintedStrip({ url, alt, format }: PrintedStripProps) {
  const reducedMotion = useReducedMotion();
  return (
    <div className={styles.rest}>
      {format === "reveal" ? (
        <video
          className={styles.reveal}
          // A point just after the start, so iPhones show a picture before it plays.
          src={`${url}#t=0.6`}
          aria-label={alt}
          autoPlay={!reducedMotion}
          controls
          loop
          muted
          playsInline
        />
      ) : (
        <img className={styles[format]} src={url} alt={alt} />
      )}
    </div>
  );
}
