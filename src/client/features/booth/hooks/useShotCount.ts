import type { CountdownSeconds } from "@shared/booth/vocabulary.ts";
import { useEffect, useState } from "react";

export type ShotCount =
  /** The pose is on show; the count has not begun. */
  | { readonly kind: "pose" }
  | { readonly kind: "count"; readonly seconds: number }
  /** The shutter has gone and the photo is on its way. */
  | { readonly kind: "taken" };

const POSE: ShotCount = { kind: "pose" };
const TAKEN: ShotCount = { kind: "taken" };

/** Where a shot is right now, and how long until that changes. */
export function readShotCount(
  msToShutter: number,
  countdown: CountdownSeconds,
): { readonly count: ShotCount; readonly changesIn: number | null } {
  if (msToShutter <= 0) return { count: TAKEN, changesIn: null };
  const seconds = Math.ceil(msToShutter / 1000);
  if (seconds > countdown) return { count: POSE, changesIn: msToShutter - countdown * 1000 };
  return { count: { kind: "count", seconds }, changesIn: msToShutter - (seconds - 1) * 1000 };
}

/**
 * Counts down to a shutter time on any clock. Each step is worked out again from that clock, so a
 * busy phone can show a number late but never drifts from the moment the photo is taken.
 */
export function useShotCount(
  fireAt: number | null,
  countdown: CountdownSeconds,
  now: () => number,
): ShotCount {
  const [count, setCount] = useState<ShotCount>(POSE);

  useEffect(() => {
    if (fireAt === null) {
      setCount(POSE);
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const step = () => {
      const { count: next, changesIn } = readShotCount(fireAt - now(), countdown);
      setCount(next);
      if (changesIn !== null) timer = setTimeout(step, changesIn);
    };
    step();
    return () => clearTimeout(timer);
  }, [fireAt, countdown, now]);

  return count;
}
