import type { FiledReport } from "@shared/ledger/protocol.ts";
import type { REPORT_REASONS } from "@shared/room/protocol.ts";
import styles from "./desk.module.css";

const REASONS: Readonly<Record<(typeof REPORT_REASONS)[number], string>> = {
  "unwanted-contact": "Unwanted contact",
  "remove-my-photo": "Wants a photo removed",
  inappropriate: "Something inappropriate",
  other: "Something else",
};
const nameOf = (reason: string): string =>
  Object.entries(REASONS).find(([id]) => id === reason)?.[1] ?? reason;

const filedOn = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Newest first, because someone may be waiting for an answer. */
export function Reports({ reports }: { readonly reports: readonly FiledReport[] }) {
  return (
    <section className={styles.section} aria-labelledby="reports-title">
      <h2 id="reports-title">Reports</h2>
      {reports.length === 0 && <p>Nobody has reported anything.</p>}
      <ul className={styles.reports}>
        {reports.toReversed().map(({ id, filedAt, reason, details, contact, invite }) => (
          <li key={id}>
            <h3>{nameOf(reason)}</h3>
            <p className={styles.soft}>{filedOn.format(filedAt)}</p>
            {details && <p>{details}</p>}
            {contact && <p>Answer to: {contact}</p>}
            {invite && <p className={styles.soft}>Invitation: {invite}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
