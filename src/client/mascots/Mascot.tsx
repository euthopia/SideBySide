import fig from "../assets/mascots/fig-studio.webp";
import pip from "../assets/mascots/pip-studio.webp";
import styles from "./Mascot.module.css";

/** Pip is the rabbit and Fig is the bear. They turn up to wait and to celebrate, never in a photo unasked. */
export type Character = "pip" | "fig";

const PICTURES: Readonly<Record<Character, string>> = { pip, fig };

interface MascotProps {
  readonly who: Character;
  readonly className?: string | undefined;
}

export function Mascot({ who, className }: MascotProps) {
  return (
    <img
      src={PICTURES[who]}
      alt=""
      width={360}
      height={420}
      className={[styles.mascot, className].filter(Boolean).join(" ")}
    />
  );
}

/** The two of them on one floor, arriving from either side. */
export function PipAndFig({ className }: { readonly className?: string | undefined }) {
  return (
    <div className={[styles.pair, className].filter(Boolean).join(" ")}>
      <Mascot who="pip" />
      <Mascot who="fig" />
    </div>
  );
}
