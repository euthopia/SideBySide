import { Link } from "wouter";
import styles from "./live.module.css";

/** The invitation travels in history state, so it never shows up in an address. */
export function ReportLink({ inviteKey }: { readonly inviteKey: string | undefined }) {
  return (
    <p className={styles.centred}>
      <Link href="/report" state={{ invite: inviteKey }} className={styles.report}>
        Report a problem
      </Link>
    </p>
  );
}
