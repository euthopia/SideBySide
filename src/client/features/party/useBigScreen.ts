import { useEffect, useEffectEvent, useState } from "react";
import { type Album, nextToOpen, type Poster, type Showing, turnOver } from "../../party/index.ts";

/** Long enough to find yourself in it, and to call somebody over. */
const TURN_MS = 8_000;
/** The wifi in a hall comes and goes. */
const TRY_AGAIN_MS = 5_000;
/** As many as it goes round. A hall sees the whole evening, and a laptop holds no more than it can. */
const MOST = 40;

interface BigScreenOptions {
  /** Newest first. */
  readonly ids: readonly string[];
  readonly hidden: readonly string[];
  readonly places: number;
}

/** Opens the strips one by one, keeps those whose guests said yes, and takes turns showing them. */
export function useBigScreen(album: Album, { ids, hidden, places }: BigScreenOptions) {
  const [posters, setPosters] = useState<ReadonlyMap<string, Poster | null>>(new Map());
  const [dropped, setDropped] = useState(0);
  const [{ showing, seen }, setShown] = useState<{ showing: Showing; seen: readonly string[] }>({
    showing: [],
    seen: [],
  });
  const mayShow = (id: string) => Boolean(posters.get(id)) && !hidden.includes(id);
  const pool = ids.filter(mayShow).slice(0, MOST);
  const next = nextToOpen(ids, (id) => posters.has(id), mayShow, MOST);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a dropped connection is a reason to try again.
  useEffect(() => {
    if (next === undefined) return;
    let left = false;
    let again: ReturnType<typeof setTimeout> | undefined;
    album.poster(next).then(
      (poster) => !left && setPosters((known) => new Map(known).set(next, poster)),
      () => {
        if (!left) again = setTimeout(() => setDropped((times) => times + 1), TRY_AGAIN_MS);
      },
    );
    return () => {
      left = true;
      clearTimeout(again);
    };
  }, [album, next, dropped]);

  const turn = useEffectEvent(() => {
    const before = Array.from({ length: places }, (_, place) => showing[place] ?? null);
    setShown(turnOver(before, pool, seen));
  });
  const isFull = showing.length === places && !showing.includes(null);
  const hasMore = pool.length > showing.filter((id) => id !== null).length;
  const isFilling = !isFull && hasMore;
  // Somebody took one back, or the host did.
  const isStale = showing.some((id) => id !== null && !pool.includes(id));
  // biome-ignore lint/correctness/useExhaustiveDependencies: each strip that fills a place lets the next one in.
  useEffect(() => {
    if (isStale) turn();
    const timer = setInterval(turn, isFilling ? 900 : TURN_MS);
    return () => clearInterval(timer);
  }, [isFilling, isStale, places]);

  return showing.map((id) => ({ id, poster: id === null ? null : (posters.get(id) ?? null) }));
}
