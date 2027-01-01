import type { RoomCredentials } from "@shared/room/protocol.ts";
import { useEffect, useState } from "react";
import type { LiveSession } from "../../../booth/contracts.ts";
import { openLiveSession } from "../../../live/index.ts";

/** The open connection to a room. Null for the instant before it exists. */
export function useLiveSession({ roomId, seatKey }: RoomCredentials): LiveSession | null {
  const [session, setSession] = useState<LiveSession | null>(null);

  useEffect(() => {
    const opened = openLiveSession({ roomId, seatKey });
    setSession(opened);
    return () => {
      setSession(null);
      opened.dispose();
    };
  }, [roomId, seatKey]);

  return session;
}
