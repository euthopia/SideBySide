import { useCallback, useEffect, useRef, useState } from "react";
import { useObjectUrl } from "./useObjectUrl.ts";

export interface Rendered {
  readonly status: "idle" | "drawing" | "ready" | "failed";
  /** The latest finished picture. Stays up while a newer one is drawn. */
  readonly blob: Blob | null;
  readonly url: string | null;
  retry(): void;
}

/**
 * Draws a picture whenever `draw` changes and keeps only the newest result. Null draws nothing. One at a
 * time, so somebody flicking through papers waits for the last one and not for all of them.
 */
export function useRendered(draw: (() => Promise<Blob>) | null): Rendered {
  const [attempt, setAttempt] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState<Rendered["status"]>("idle");
  const url = useObjectUrl(blob);
  const before = useRef<Promise<unknown>>(Promise.resolve());

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt draws the same thing again.
  useEffect(() => {
    if (!draw) {
      setStatus("idle");
      setBlob(null);
      return;
    }
    let superseded = false;
    setStatus("drawing");
    const drawing = before.current.then(() => (superseded ? null : draw()));
    before.current = drawing.catch(() => undefined);
    drawing.then(
      (finished) => {
        if (superseded) return;
        setBlob(finished);
        setStatus("ready");
      },
      () => {
        if (!superseded) setStatus("failed");
      },
    );
    return () => {
      superseded = true;
    };
  }, [draw, attempt]);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);
  return { status, blob, url, retry };
}
