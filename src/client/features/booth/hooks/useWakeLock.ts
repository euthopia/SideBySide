import { useEffect } from "react";

/** Keeps the screen on while the booth is open. Browsers without the feature simply dim as usual. */
export function useWakeLock(): void {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let finished = false;

    // The browser drops the lock whenever the page is hidden, so it is asked for again on return.
    const acquire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (finished) await next.release();
        else lock = next;
      } catch {
        // Refused, for example on low battery. The booth works without it.
      }
    };

    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      finished = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, []);
}
