import type { InviteCardId } from "@shared/booth/vocabulary.ts";
import { CardArt } from "./CardArt.tsx";
import { INVITE_CARDS } from "./cards.ts";
import styles from "./InviteTicket.module.css";

interface InviteTicketProps {
  readonly card: InviteCardId;
  /** The host's first name. Left out, the line on the stub stays blank. */
  readonly from?: string | undefined;
  /** Printed in place of the card's own words. */
  readonly message?: string;
  /** Printed on the stub in place of who it is from. */
  readonly stub?: string;
  readonly admits?: "one" | "everyone";
}

/** The invitation as a paper photobooth ticket: a picture, a message and a tear-off stub. */
export function InviteTicket({
  card,
  from,
  message = INVITE_CARDS[card].message,
  stub,
  admits = "one",
}: InviteTicketProps) {
  return (
    <div className={styles.shadow}>
      <div className={styles.ticket} data-card={card}>
        <CardArt card={card} />
        <p className={styles.message}>{message}</p>
        <div className={styles.stub}>
          <p className={styles.from}>{stub ?? (from ? `From ${from}` : "From")}</p>
          <p>Admits {admits}</p>
        </div>
      </div>
    </div>
  );
}

/** The same piece of paper before anything is known about the invitation. */
export function BlankTicket() {
  return (
    <div className={styles.shadow} aria-hidden="true">
      <div className={`${styles.ticket} ${styles.blank}`} data-card="classic">
        <div className={styles.unprinted} />
        <div className={styles.message} />
        <div className={styles.stub} />
      </div>
    </div>
  );
}
