import Studio from "../studio/Studio.tsx";
import { useChosenStyle } from "../studio/useChosenStyle.ts";
import styles from "./HomeScreen.module.css";
import { HowItWorks } from "./HowItWorks.tsx";
import { Ways } from "./Ways.tsx";

/** Everything past the first screen, which loads after it. */
export default function BelowTheFold() {
  const [style, choose] = useChosenStyle();
  return (
    <>
      <Ways />
      <section className={styles.studio} data-theme="booth" aria-labelledby="papers-title">
        <h2 id="papers-title">Pick your film and paper</h2>
        <div className={styles.bench}>
          <Studio style={style} onChange={choose} />
        </div>
      </section>
      <HowItWorks />
    </>
  );
}
