import { useCallback, useEffect, useState } from "react";
import type { Album, Contribution } from "../../party/index.ts";

export interface LoadedStrip {
  readonly contribution: Contribution | null;
  readonly failed: boolean;
  retry(): void;
}

/** One strip out of the album, once somebody wants to see it. */
export function useStrip(album: Album, id: string, wanted: boolean): LoadedStrip {
  const [contribution, setContribution] = useState<Contribution | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt asks again.
  useEffect(() => {
    if (!wanted) return;
    let left = false;
    setFailed(false);
    album.open(id).then(
      (opened) => !left && setContribution(opened),
      () => !left && setFailed(true),
    );
    return () => {
      left = true;
    };
  }, [album, id, wanted, attempt]);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);
  return { contribution, failed, retry };
}
