/** What a big screen shows, as places side by side. Null is a place with nothing in it yet. */
export type Showing = readonly (string | null)[];

/**
 * Which strip to open next, newest first, so one that has just arrived never waits. It stops once `most`
 * of them may be shown, because a laptop in a hall holds no more than it can.
 */
export function nextToOpen(
  ids: readonly string[],
  isOpened: (id: string) => boolean,
  mayShow: (id: string) => boolean,
  most: number,
): string | undefined {
  let found = 0;
  for (const id of ids) {
    if (found >= most) return undefined;
    if (!isOpened(id)) return id;
    if (mayShow(id)) found++;
  }
  return undefined;
}

/**
 * The next thing to show. Something new comes before anything seen, and after that whatever has been away
 * longest. One place changes at a time, so there is always something to look at.
 *
 * `pool` is everything that may be shown, newest first. `seen` is what has been, oldest first.
 */
export function turnOver(
  showing: Showing,
  pool: readonly string[],
  seen: readonly string[],
): { readonly showing: Showing; readonly seen: readonly string[] } {
  // Whatever its guest or the host has just withdrawn leaves at once.
  const still = showing.map((id) => (id !== null && pool.includes(id) ? id : null));
  const waiting = pool.filter((id) => !still.includes(id));
  const next =
    waiting.find((id) => !seen.includes(id)) ?? seen.find((id) => waiting.includes(id)) ?? null;
  if (next === null) return { showing: still, seen };
  const at = still.includes(null) ? still.indexOf(null) : longestUp(still, seen);
  return {
    showing: still.with(at, next),
    seen: [...seen.filter((id) => id !== next), next],
  };
}

const longestUp = (showing: Showing, seen: readonly string[]): number =>
  showing.reduce<number>(
    (oldest, id, at) =>
      seen.indexOf(id ?? "") < seen.indexOf(showing[oldest] ?? "") ? at : oldest,
    0,
  );
