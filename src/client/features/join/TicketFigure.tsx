import type { ReactNode } from "react";
import { Drapes } from "../../ui/index.ts";
import styles from "./TicketFigure.module.css";

/** A ticket between the curtains, slightly askew. */
export function TicketFigure({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <Drapes />
      <div className={styles.ticket}>{children}</div>
    </>
  );
}
