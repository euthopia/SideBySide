import type { Style } from "../../booth/contracts.ts";
import { FrameSwatch } from "../../strip/index.ts";
import { isSameStyle, styleName } from "../../style/index.ts";
import styles from "./Favourites.module.css";

interface FavouritesProps {
  readonly styles: readonly Style[];
  readonly current: Style;
  readonly onChoose: (style: Style) => void;
}

/** The combinations somebody kept, one tap away. Nothing at all until there is one. */
export function Favourites({ styles: kept, current, onChoose }: FavouritesProps) {
  if (kept.length === 0) return null;
  return (
    <ul className={styles.favourites} aria-label="Your favourites">
      {kept.map((style) => (
        <li key={styleName(style)}>
          <button
            type="button"
            aria-pressed={isSameStyle(style, current)}
            onClick={() => onChoose(style)}
          >
            <FrameSwatch frame={style.frame} className={styles.swatch} />
            {styleName(style)}
          </button>
        </li>
      ))}
    </ul>
  );
}
