import { ApiError } from "../api/index.ts";
import { thumbnail } from "../strip/index.ts";
import { isGone } from "./gone.ts";
import type { Contribution } from "./index.ts";

const AT_ONCE = 3;
/** A full party's strips are hundreds of megabytes, and a phone has no room for them all. */
const KEPT = 6;
/** Sharp on a phone, where the pictures on the wall are about a third of this. */
const GLIMPSE_WIDTH = 320;
/** Four of them side by side are wider than most televisions. */
const POSTER_WIDTH = 720;

/** What hangs on the wall. */
export interface Glimpse {
  readonly from: string;
  readonly picture: Blob;
}

/** What hangs on a big screen, sharp enough for the front row. */
export interface Poster extends Pick<Contribution, "from" | "wish"> {
  readonly picture: Blob;
}

export interface Album {
  open(id: string): Promise<Contribution>;
  /** A small copy, which is kept for as long as the page is. */
  glance(id: string): Promise<Glimpse>;
  /**
   * A larger copy, which is the caller’s to keep. Null when it will never be for a big screen: its guest
   * didn't say so, or took it back, or it can't be read. Anything else is worth asking for again.
   */
  poster(id: string): Promise<Poster | null>;
  /**
   * Each of these in order, without any that their guests have just taken back. Whoever asks holds no
   * more of them than they choose to.
   */
  inOrder(ids: readonly string[]): AsyncGenerator<Contribution>;
}

/** The strips of a party, fetched and opened a few at a time and put away again. */
export function createAlbum(
  fetchOne: (id: string) => Promise<Contribution>,
  shrink: (strip: Blob, width: number) => Promise<Blob> = thumbnail,
): Album {
  const takeTurns = inTurn(AT_ONCE);
  const opened = remembering((id) => takeTurns(() => fetchOne(id)), KEPT);
  const glimpses = remembering(async (id): Promise<Glimpse> => {
    const { strip, from } = await opened(id);
    return { from, picture: await shrink(strip, GLIMPSE_WIDTH) };
  });

  return {
    open: opened,
    glance: glimpses,
    async poster(id) {
      try {
        const { strip, from, wish, forEveryone } = await opened(id);
        return forEveryone ? { from, wish, picture: await shrink(strip, POSTER_WIDTH) } : null;
      } catch (error) {
        if (error instanceof ApiError && !isGone(error)) throw error;
        return null;
      }
    },
    async *inOrder(ids) {
      for (const [index, id] of ids.entries()) {
        // The next ones are on their way while this one is looked at.
        for (const next of ids.slice(index + 1, index + AT_ONCE))
          opened(next).catch(() => undefined);
        const contribution = await opened(id).catch((error: unknown) => {
          if (isGone(error)) return null;
          throw error;
        });
        if (contribution) yield contribution;
      }
    },
  };
}

/** Lets so many run at once, and the rest wait. */
function inTurn(atOnce: number) {
  const queue: (() => void)[] = [];
  let busy = 0;
  return async <T>(work: () => Promise<T>): Promise<T> => {
    if (busy < atOnce) busy++;
    else await new Promise<void>((resolve) => queue.push(resolve));
    try {
      return await work();
    } finally {
      const next = queue.shift();
      if (next) next();
      else busy--;
    }
  };
}

/** Does each thing once, for as long as it is among the last few asked for. Failures are forgotten. */
function remembering<T>(
  work: (id: string) => Promise<T>,
  most = Number.POSITIVE_INFINITY,
): (id: string) => Promise<T> {
  const known = new Map<string, Promise<T>>();
  return (id) => {
    const made = known.get(id) ?? work(id);
    known.delete(id);
    known.set(id, made);
    made.catch(() => known.get(id) === made && known.delete(id));
    const [oldest] = known.keys();
    if (known.size > most && oldest !== undefined) known.delete(oldest);
    return made;
  };
}
