import { Link } from "wouter";
import type { Style } from "../../booth/contracts.ts";
import { styleName } from "../../style/index.ts";
import { ButtonLink } from "../../ui/index.ts";
import styles from "./StripLine.module.css";

/** Strips the booth's own printer made from our sample photos. The file name is the style. */
const PRINTS = import.meta.glob<string>("../../assets/wall/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

const HUNG: readonly Style[] = [
  { film: "cherry-flash", frame: "picnic-club" },
  { film: "milk-tea", frame: "honey-bee" },
  { film: "silver-kiss", frame: "fast-friends" },
  { film: "angel-bloom", frame: "rose-ballet" },
  { film: "summer-1998", frame: "field-day" },
  { film: "original", frame: "cherry-crush" },
  { film: "seoul-milk", frame: "salt-air" },
  { film: "tokyo-2004", frame: "bedtime-club" },
  { film: "butter-film", frame: "buttercup" },
  { film: "strawberry-diary", frame: "love-letter" },
];

/** What comes out of the booth, drying on a line. Take one down and it opens in Studio. */
export function StripLine() {
  return (
    <section className={styles.wall} data-theme="cherry" aria-labelledby="line-title">
      <div className={styles.words}>
        <h2 id="line-title">Pick one off the line</h2>
        <p>Every film and paper is yours to try.</p>
      </div>
      <ul className={styles.line}>
        {HUNG.map((style) => (
          <li key={styleName(style)}>
            <Link href={`/style/${style.film}/${style.frame}`} className={styles.strip}>
              <img
                src={PRINTS[`../../assets/wall/${style.film}_${style.frame}.webp`]}
                alt={`A sample strip, ${styleName(style)}`}
                width={420}
                height={1260}
                loading="lazy"
              />
            </Link>
          </li>
        ))}
      </ul>
      <div className={styles.more}>
        <ButtonLink to="/studio">Open Studio</ButtonLink>
      </div>
    </section>
  );
}
