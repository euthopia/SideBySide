/** Two halves taken further apart than this are not one moment, so the shot failed. */
export const MAX_LATENESS_MS = 400;
/** With nobody to match, a busy phone may be late. This late, it was asleep and so was the pose. */
export const ASLEEP_MS = 5_000;

const APPROACH_MS = 20;

/**
 * Calls `onFire` when `now()` reaches `target`, with how late it ran. One long timer may drift or be
 * coalesced, so the last stretch uses short ones; that lands well within a single camera frame
 * without blocking the page. Returns a function that cancels it.
 */
export function fireAt(
  now: () => number,
  target: number,
  onFire: (latenessMs: number) => void,
): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const approach = (): void => {
    const remaining = target - now();
    timer = setTimeout(check, remaining > APPROACH_MS ? remaining - APPROACH_MS : 1);
  };
  const check = (): void => {
    const lateness = now() - target;
    if (lateness >= 0) onFire(lateness);
    else approach();
  };
  approach();
  return () => clearTimeout(timer);
}
