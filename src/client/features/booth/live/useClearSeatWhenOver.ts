import { useEffect } from "react";
import { savedSeat } from "../../../api/index.ts";
import type { LiveStatus } from "../../../booth/contracts.ts";

/** Forgets the seat once the room is over. Another tab that took it over still needs it. */
export function useClearSeatWhenOver(roomId: string, status: LiveStatus): void {
  const isOver = status.kind === "ended" && status.because !== "replaced";
  useEffect(() => {
    if (isOver) savedSeat.forget(roomId);
  }, [isOver, roomId]);
}
