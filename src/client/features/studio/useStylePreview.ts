import { useMemo, useState } from "react";
import type { StripContent, StripRow, Style } from "../../booth/contracts.ts";
import { createStripRenderer } from "../../strip/index.ts";
import { useRendered } from "../booth/hooks/useRendered.ts";

export type PreviewShape = "strip" | "square" | "card";

interface StylePreview {
  /** Addresses of the print with the film, and without it. */
  readonly after: string | null;
  readonly before: string | null;
  readonly isDrawing: boolean;
}

/** The finished print, drawn by the printer itself, so what is chosen here is what comes out. */
export function useStylePreview(
  rows: readonly StripRow[] | null,
  { film, frame }: Style,
  shape: PreviewShape,
): StylePreview {
  const [renderer] = useState(() => createStripRenderer({ isDraft: true }));
  const draw = useMemo(
    () => rows && (() => renderer[shape]({ ...CAPTION, rows, film, frame })),
    [renderer, rows, film, frame, shape],
  );
  const after = useRendered(draw);
  // Waits its turn, so comparing never slows the print somebody is waiting for.
  const drawBefore = useMemo(
    () =>
      rows && after.status === "ready" && film !== "original"
        ? () => renderer[shape]({ ...CAPTION, rows, film: "original", frame })
        : null,
    [renderer, rows, film, frame, shape, after.status],
  );
  const before = useRendered(drawBefore);
  return {
    after: after.url,
    before: before.status === "ready" ? before.url : null,
    isDrawing: after.status === "drawing",
  };
}

const CAPTION: Omit<StripContent, "rows" | "film" | "frame"> = {
  date: null,
  places: ["Kuala Lumpur", "London"],
  distance: null,
  firstStrip: false,
};
