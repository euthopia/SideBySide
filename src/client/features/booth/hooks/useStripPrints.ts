import { useCallback, useMemo, useState } from "react";
import type { CoverContent, StripContent, StripRenderer } from "../../../booth/contracts.ts";
import { createStripRenderer } from "../../../strip/index.ts";
import { type Rendered, useRendered } from "./useRendered.ts";

type Extra = "sheet" | "square" | "cover" | "postcard" | "gif" | "reveal";

/** What some prints need besides the strip. Keep each the same object until it changes. */
interface PrintChoices {
  readonly cover?: CoverChoice;
  /** Of the places on a postcard. */
  readonly names?: readonly string[];
}

/** What somebody decides about the front of their magazine. */
export type CoverChoice = Pick<CoverContent, "title" | "front" | "words">;

export interface StripPrints {
  readonly strip: Rendered;
  readonly sheet: Rendered;
  readonly square: Rendered;
  readonly cover: Rendered;
  readonly postcard: Rendered;
  readonly gif: Rendered;
  readonly reveal: Rendered;
  /** Everything but the strip takes a moment, so it is made only once somebody asks. */
  request(extra: Extra): void;
}

/** Draws the strip, and the other ways to keep it, for the content on screen. Null draws nothing. */
export function useStripPrints(
  latest: StripContent | null,
  { cover, names }: PrintChoices = {},
): StripPrints {
  const [renderer] = useState<StripRenderer>(createStripRenderer);
  const [requested, setRequested] = useState<Readonly<Record<Extra, boolean>>>({
    sheet: false,
    square: false,
    cover: false,
    postcard: false,
    gif: false,
    reveal: false,
  });
  const content = useUnchanged(latest);

  const strip = useRendered(
    useMemo(() => content && (() => renderer.strip(content)), [renderer, content]),
  );
  const sheet = useRendered(
    useMemo(
      () => (content && requested.sheet ? () => renderer.sheet(content) : null),
      [renderer, content, requested.sheet],
    ),
  );
  const square = useRendered(
    useMemo(
      () => (content && requested.square ? () => renderer.square(content) : null),
      [renderer, content, requested.square],
    ),
  );
  const front = useRendered(
    useMemo(
      () =>
        content && cover && requested.cover ? () => renderer.cover({ ...content, ...cover }) : null,
      [renderer, content, cover, requested.cover],
    ),
  );
  const postcard = useRendered(
    useMemo(
      () =>
        content && names && requested.postcard
          ? () => renderer.postcard({ ...content, names })
          : null,
      [renderer, content, names, requested.postcard],
    ),
  );
  const gif = useRendered(
    useMemo(
      () => (content && requested.gif ? () => renderer.gif(content) : null),
      [renderer, content, requested.gif],
    ),
  );
  const reveal = useRendered(
    useMemo(
      () => (content && requested.reveal ? () => renderer.reveal(content) : null),
      [renderer, content, requested.reveal],
    ),
  );
  const request = useCallback(
    (extra: Extra) => setRequested((current) => ({ ...current, [extra]: true })),
    [],
  );
  return { strip, sheet, square, cover: front, postcard, gif, reveal, request };
}

/** Room updates arrive for many reasons. Only a real change to the strip should draw it again. */
function useUnchanged(latest: StripContent | null): StripContent | null {
  const [content, setContent] = useState(latest);
  if (latest !== content && !isSameStrip(latest, content)) {
    setContent(latest);
    return latest;
  }
  return content;
}

function isSameStrip(a: StripContent | null, b: StripContent | null): boolean {
  if (!a || !b) return a === b;
  return (
    a.frame === b.frame &&
    a.film === b.film &&
    a.strength === b.strength &&
    a.date === b.date &&
    a.distance === b.distance &&
    a.firstStrip === b.firstStrip &&
    a.places.join() === b.places.join() &&
    a.rows.length === b.rows.length &&
    blobsOf(a).every((blob, index) => blob === blobsOf(b)[index])
  );
}

const blobsOf = (content: StripContent): Blob[] =>
  content.rows.flatMap((row) => (row.kind === "split" ? [row.left, row.right] : [row.photo]));
