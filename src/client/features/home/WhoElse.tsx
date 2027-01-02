import { type LookId, Mascot } from "../../mascots/index.ts";
import { ButtonLink } from "../../ui/index.ts";
import styles from "./WhoElse.module.css";

const PARADE: readonly (readonly ["pip" | "fig", LookId])[] = [
  ["fig", "sailor"],
  ["pip", "honey"],
  ["fig", "magic"],
  ["pip", "ballet"],
  ["fig", "tweed"],
  ["pip", "racing"],
];

/** Pip and Fig, in some of what there is to earn. */
export function WhoElse() {
  return (
    <section className={styles.parade} aria-labelledby="parade-title">
      <div className={styles.words}>
        <h2 id="parade-title">Pip and Fig dress up</h2>
        <p>Every picture you finish earns them something to wear. Nothing to buy.</p>
        <ButtonLink to="/wardrobe" variant="secondary">
          See the wardrobe
        </ButtonLink>
      </div>
      <div className={styles.row} aria-hidden>
        {PARADE.map(([who, look]) => (
          <div key={look} className={styles.one}>
            <Mascot who={who} look={look} />
          </div>
        ))}
      </div>
    </section>
  );
}
