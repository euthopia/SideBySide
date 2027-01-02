import { useEffect, useRef } from "react";

/** Calls `count` the first time a step is reached on this visit. */
export function useMilestone(reached: boolean, count: () => void): void {
  const counted = useRef(false);
  useEffect(() => {
    if (!reached || counted.current) return;
    counted.current = true;
    count();
  }, [reached, count]);
}
