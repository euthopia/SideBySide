import type { FunnelEvent } from "@shared/room/protocol.ts";
import { useEffect, useRef } from "react";
import { track } from "../../../api/index.ts";

/** Counts a funnel step the first time it is reached on this visit. */
export function useMilestone(
  reached: boolean,
  name: FunnelEvent["name"],
  mode: FunnelEvent["mode"],
): void {
  const counted = useRef(false);
  useEffect(() => {
    if (!reached || counted.current) return;
    counted.current = true;
    track({ name, mode });
  }, [reached, name, mode]);
}
