import { useCallback, useState } from "react";
import { createStripRenderer } from "../../../strip/index.ts";
import { CardKeepsake, type CardKeepsakeProps } from "./CardKeepsake.tsx";

interface PictureKeepsakeProps extends CardKeepsakeProps {
  readonly left: Blob;
  readonly right: Blob;
  /** As printed on the card. */
  readonly date: string;
}

/** Two halves taken at different times, joined on one card on this phone. */
export function PictureKeepsake({ left, right, date, ...keepsake }: PictureKeepsakeProps) {
  const [renderer] = useState(() => createStripRenderer());
  const draw = useCallback(
    () =>
      renderer.card({
        frame: "ivory-classic",
        film: "original",
        rows: [{ kind: "split", left, right }],
        date,
        places: [],
        distance: null,
        firstStrip: false,
      }),
    [renderer, left, right, date],
  );
  return <CardKeepsake {...keepsake} draw={draw} />;
}
