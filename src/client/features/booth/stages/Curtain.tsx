import type { ReactNode } from "react";
import styles from "./Curtain.module.css";

/** The booth's velvet, drawn over one half while the two of them keep a secret. */
export function ClosedCurtain({ children }: { readonly children: ReactNode }) {
  return (
    <div className={styles.closed}>
      <p>{children}</p>
    </div>
  );
}

/** Parts once over whatever it is given. Put it back with a new key. */
export function PartingCurtain({ children }: { readonly children: ReactNode }) {
  return (
    <div className={styles.stage}>
      {children}
      <div className={`${styles.cloth} ${styles.left}`} aria-hidden />
      <div className={`${styles.cloth} ${styles.right}`} aria-hidden />
    </div>
  );
}
