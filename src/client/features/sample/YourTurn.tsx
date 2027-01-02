import { ButtonLink } from "../../ui/index.ts";
import styles from "./sample.module.css";

/** What the sample booth is for. */
export function YourTurn() {
  return (
    <div className={styles.turn}>
      <h2>Now one of you two?</h2>
      <ButtonLink to="/invite">Invite someone</ButtonLink>
      <ButtonLink to="/solo" variant="secondary">
        Use one phone
      </ButtonLink>
    </div>
  );
}
