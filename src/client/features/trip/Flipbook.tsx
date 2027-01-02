import { useEffect, useState } from "react";
import { useReducedMotion } from "../booth/hooks/useMediaQuery.ts";
import { RowPhoto } from "../booth/stages/RowPhoto.tsx";
import styles from "./trip.module.css";

const EACH_MS = 900;

/** The same person, standing still while the place changes behind them. */
export function Flipbook({ photos }: { readonly photos: readonly Blob[] }) {
  const isStill = useReducedMotion() || photos.length < 2;
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (isStill) return;
    const timer = setInterval(() => setTurn((current) => current + 1), EACH_MS);
    return () => clearInterval(timer);
  }, [isStill]);
  const shown = isStill ? photos.length - 1 : turn % photos.length;
  return (
    <div className={styles.flipbook} role="img" aria-label="Your photos so far, one after another">
      {photos.map((photo, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a page is its place in the book.
        <div key={index} data-shown={index === shown || undefined}>
          <RowPhoto row={{ kind: "full", photo }} alt="" />
        </div>
      ))}
    </div>
  );
}
