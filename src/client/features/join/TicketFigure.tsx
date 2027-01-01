import type { ReactNode } from "react";
import styles from "./TicketFigure.module.css";

/** Lays a ticket on the table, slightly askew. */
export function TicketFigure({ children }: { readonly children: ReactNode }) {
  return <div className={styles.ticket}>{children}</div>;
}
