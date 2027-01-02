import { useCallback, useEffect, useRef, useState } from "react";
import { failureMessage } from "./failure-message.ts";

/** How often to look for news while someone is watching for it. */
const LOOK_AGAIN_MS = 30_000;

const never = () => false;

export type Loaded<T> =
  | { readonly kind: "loading" }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "gone" }
  | { readonly kind: "found"; readonly value: T };

/** Loads something other people can change, and looks again on return to the page and every so often. */
export function useKeptFresh<T>(
  load: () => Promise<T | null>,
  /** Nothing more will happen to it, so it is left alone. Keep this the same function. */
  isSettled: (value: T) => boolean = never,
) {
  const [loaded, setLoaded] = useState<Loaded<T>>({ kind: "loading" });

  const newest = useRef(0);
  const latest = useRef(loaded);
  useEffect(() => {
    latest.current = loaded;
  });

  const refresh = useCallback(() => {
    const own = ++newest.current;
    const isNews = () => own === newest.current;
    load().then(
      (value) => {
        // An older answer that took longer knows less.
        if (isNews()) setLoaded(value === null ? { kind: "gone" } : { kind: "found", value });
      },
      (error: unknown) =>
        isNews() &&
        // What is already on screen is better than an error about a background check.
        setLoaded((current) =>
          current.kind === "found" ? current : { kind: "failed", message: failureMessage(error) },
        ),
    );
  }, [load]);

  useEffect(() => {
    refresh();
    const lookIfVisible = () => {
      const settled = latest.current.kind === "found" && isSettled(latest.current.value);
      if (document.visibilityState === "visible" && !settled) refresh();
    };
    const timer = setInterval(lookIfVisible, LOOK_AGAIN_MS);
    document.addEventListener("visibilitychange", lookIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", lookIfVisible);
    };
  }, [refresh, isSettled]);

  return { loaded, refresh };
}
