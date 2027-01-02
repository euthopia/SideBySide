import { useCallback, useState } from "react";

/** Someone coming back this long after the reveal finds the strip already printed. */
const MISSED_BY_MS = 10_000;

export interface Reveal {
  readonly printing: boolean;
  readonly startsIn: () => number;
  finish(): void;
}

/** Runs the printer once, when the strip is agreed. */
export function useReveal(msUntilReveal: () => number): Reveal {
  const [printing, setPrinting] = useState(() => msUntilReveal() > -MISSED_BY_MS);

  // A strip that took a moment to draw still gets its whole entrance.
  const startsIn = useCallback(() => Math.max(0, msUntilReveal()), [msUntilReveal]);
  const finish = useCallback(() => setPrinting(false), []);

  return { printing, startsIn, finish };
}
