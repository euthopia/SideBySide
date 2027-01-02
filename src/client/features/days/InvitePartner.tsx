import { PipAndFig } from "../../mascots/index.ts";
import { type Access, linkTo } from "../../sealed/index.ts";
import { SendLink } from "../booth/stages/SendLink.tsx";
import styles from "./days.module.css";

/** Until someone takes the other seat. Taking today's half does not have to wait for them. */
export function InvitePartner({ access }: { readonly access: Access }) {
  return (
    <section className={styles.invite} aria-labelledby="invite-title">
      <div className={styles.asking}>
        <div>
          <h2 id="invite-title">Who’s your other half?</h2>
          <p>Send this to one person. It works for the first one who joins.</p>
        </div>
        <PipAndFig />
      </div>
      <SendLink
        link={linkTo("days", access)}
        text="One photo a day, half each. Want to do it with me?"
        copyLabel="Copy link for them"
      />
    </section>
  );
}
