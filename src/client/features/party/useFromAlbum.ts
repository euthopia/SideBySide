import { useCallback, useEffect, useState } from "react";

export interface FromAlbum<T> {
  readonly found: T | null;
  readonly failed: boolean;
  retry(): void;
}

/** One thing out of the album, once somebody wants to see it. Keep `take` the same function. */
export function useFromAlbum<T>(
  take: (id: string) => Promise<T>,
  id: string,
  wanted: boolean,
): FromAlbum<T> {
  const [found, setFound] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt asks again.
  useEffect(() => {
    if (!wanted) return;
    let left = false;
    setFailed(false);
    take(id).then(
      (taken) => !left && setFound(taken),
      () => !left && setFailed(true),
    );
    return () => {
      left = true;
    };
  }, [take, id, wanted, attempt]);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);
  return { found, failed, retry };
}
