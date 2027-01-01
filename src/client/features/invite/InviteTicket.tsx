import type { InviteCardId } from "@shared/booth/vocabulary.ts";
import { CardArt } from "./CardArt.tsx";
import { INVITE_CARDS } from "./cards.ts";
import styles from "./InviteTicket.module.css";

interface InviteTicketProps {
  readonly card: InviteCardId;
  /** The host's first name. Left out, the line on the stub stays blank. */
  readonly from?: string | undefined;
}

/** The invitation as a paper photobooth ticket: a picture, a message and a tear-off stub. */
export function InviteTicket({ card, from }: InviteTicketProps) {
  return (
    <div className={styles.shadow}>
      <div className={styles.ticket} data-card={card}>
        <CardArt card={card} />
        <p className={styles.message}>{INVITE_CARDS[card].message}</p>
        <div className={styles.stub}>
          <p className={styles.from}>{from ? `From ${from}` : "From"}</p>
          <p>Admits one</p>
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
