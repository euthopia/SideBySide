import { useCallback, useMemo, useState } from "react";
import type { CoverContent, StripContent, StripRenderer } from "../../../booth/contracts.ts";
import { createStripRenderer } from "../../../strip/index.ts";
import { type Rendered, useRendered } from "./useRendered.ts";

type Extra = "sheet" | "square" | "cover" | "postcard" | "gif" | "reveal";

/** What some prints need besides the strip. Keep each the same object until it changes. */
interface PrintChoices {
  readonly cover?: CoverChoice;
  /** While somebody is still choosing. What they keep is drawn again, as sharp as it can be. */
  readonly isDraft?: boolean;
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
  { cover, names, isDraft = false }: PrintChoices = {},
): StripPrints {
  const renderer = useMemo<StripRenderer>(() => createStripRenderer({ isDraft }), [isDraft]);
  const [requested, setRequested] = useState<Readonly<Record<Extra, boolean>>>({
    sheet: false,
    square: false,
    cover: false,
    postcard: false,
    gif: false,
    reveal: false,
  });
  const content = useUnchanged(latest);
  // Nobody looks at the others while choosing a paper, and each is as much work as the strip.
  const extras = isDraft ? null : content;

  const strip = useRendered(
    useMemo(() => content && (() => renderer.strip(content)), [renderer, content]),
  );
  const sheet = useRendered(
    useMemo(
      () => (extras && requested.sheet ? () => renderer.sheet(extras) : null),
      [renderer, extras, requested.sheet],
    ),
  );
  const square = useRendered(
    useMemo(
      () => (extras && requested.square ? () => renderer.square(extras) : null),
      [renderer, extras, requested.square],
    ),
  );
  const front = useRendered(
    useMemo(
      () =>
        extras && cover && requested.cover ? () => renderer.cover({ ...extras, ...cover }) : null,
      [renderer, extras, cover, requested.cover],
    ),
  );
  const postcard = useRendered(
    useMemo(
      () =>
        extras && names && requested.postcard
          ? () => renderer.postcard({ ...extras, names })
          : null,
      [renderer, extras, names, requested.postcard],
    ),
  );
  const gif = useRendered(
    useMemo(
      () => (extras && requested.gif ? () => renderer.gif(extras) : null),
      [renderer, extras, requested.gif],
    ),
  );
  const reveal = useRendered(
    useMemo(
      () => (extras && requested.reveal ? () => renderer.reveal(extras) : null),
      [renderer, extras, requested.reveal],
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
    a.shape === b.shape &&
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
