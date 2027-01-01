import type { InviteDetails, RoomCredentials } from "@shared/room/protocol.ts";
import { useState } from "react";
import { replaceInvite, savedSeat } from "../../../api/index.ts";

export const inviteLink = ({ inviteKey }: InviteDetails): string =>
  new URL(`/join/${inviteKey}`, window.location.origin).href;

/** The host's current invitation, and swapping it for a new one if the old link got around. */
export function useInvitation(credentials: RoomCredentials, initial: InviteDetails | null) {
  const [current, setCurrent] = useState(initial);
  const [progress, setProgress] = useState<"idle" | "replacing" | "failed">("idle");

  const replace = async () => {
    setProgress("replacing");
    try {
      const invite = await replaceInvite(credentials);
      const seat = savedSeat.load();
      if (seat?.roomId === credentials.roomId) savedSeat.save({ ...seat, invite });
      setCurrent(invite);
      setProgress("idle");
    } catch {
      setProgress("failed");
    }
  };

  return {
    current,
    replacing: progress === "replacing",
    failed: progress === "failed",
    replace: () => void replace(),
  };
}

export type Invitation = ReturnType<typeof useInvitation>;
