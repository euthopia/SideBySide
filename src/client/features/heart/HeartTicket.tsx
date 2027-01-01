import { InviteTicket } from "../invite/InviteTicket.tsx";
import styles from "./heart.module.css";
import { INVITATION } from "./words.ts";

/** Says nothing about who sent it. Small enough to leave the buttons on the first screen. */
export const HeartTicket = () => (
  <div className={styles.ticket}>
    <InviteTicket card="romantic" message={INVITATION} stub="Seven days" />
  </div>
);
