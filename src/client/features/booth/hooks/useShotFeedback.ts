import { useEffect } from "react";
import type { BoothFeedback } from "./useBoothFeedback.ts";
import type { ShotCount } from "./useShotCount.ts";

/** One tick per number and a shutter at the end. `count` is null outside a shot. */
export function useShotFeedback(count: ShotCount | null, feedback: BoothFeedback): void {
  const kind = count?.kind;
  const seconds = count?.kind === "count" ? count.seconds : null;

  useEffect(() => {
    if (seconds !== null) feedback.tick();
  }, [seconds, feedback]);

  useEffect(() => {
    if (kind === "taken") feedback.shutter();
  }, [kind, feedback]);
}
