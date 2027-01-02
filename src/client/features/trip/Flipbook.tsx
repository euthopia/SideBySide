import { useEffect, useState } from "react";
import type { Stop } from "../../trip/index.ts";
import { useReducedMotion } from "../booth/hooks/useMediaQuery.ts";
import { RowPhoto } from "../booth/stages/RowPhoto.tsx";
import styles from "./trip.module.css";

const EACH_MS = 900;

/** The same person, standing still while the place changes behind them. */
export function Flipbook({ stops }: { readonly stops: readonly Stop[] }) {
  const isStill = useReducedMotion() || stops.length < 2;
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (isStill) return;
    const timer = setInterval(() => setTurn((current) => current + 1), EACH_MS);
    return () => clearInterval(timer);
  }, [isStill]);
  const shown = isStill ? stops.length - 1 : turn % stops.length;
  return (
    <div
      className={styles.flipbook}
      data-shape={stops[0]?.shape}
      role="img"
      aria-label="Your photos so far, one after another"
    >
      {stops.map(({ id, photo, shape }, index) => (
        <div key={id} data-shown={index === shown || undefined}>
          <RowPhoto row={{ kind: "full", photo }} alt="" shape={shape} />
        </div>
      ))}
    </div>
  );
}
