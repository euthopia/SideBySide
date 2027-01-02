import { useSyncExternalStore } from "react";
import type { LookId } from "./looks.ts";
import styles from "./Mascot.module.css";
import { type Character, type Wardrobe, wardrobe } from "./wardrobe.ts";

/** Addresses only. Each picture is fetched when somebody actually wears it. */
const PICTURES = import.meta.glob<string>("../assets/mascots/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

export const mascotPicture = (art: `${Character}-${LookId}`): string =>
  PICTURES[`../assets/mascots/${art}.webp`] ?? "";

export const useWardrobe = (): Wardrobe =>
  useSyncExternalStore(wardrobe.subscribe, wardrobe.get, wardrobe.get);

interface MascotProps {
  readonly who: Character;
  /** Left out, they wear whatever this person last dressed them in. */
  readonly look?: LookId;
  readonly className?: string | undefined;
}

export function Mascot({ who, look, className }: MascotProps) {
  const { wearing } = useWardrobe();
  const worn = look ?? wearing[who];
  return (
    <img
      key={worn}
      src={mascotPicture(`${who}-${worn}`)}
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
