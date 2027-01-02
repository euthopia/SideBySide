import { partnerOf } from "@shared/booth/vocabulary.ts";
import type { RoomState } from "@shared/room/state.ts";
import { useState } from "react";
import type { LiveSession } from "../../../booth/contracts.ts";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import { PhotoCheck } from "../stages/PhotoCheck.tsx";
import { retakeBlocked, retakesLeft, type SeatedRoom, slotPhotos } from "./room-view.ts";

const kept = (room: RoomState): number => room.slots.filter((slot) => slot.kept).length;

/**
 * The photo this person has yet to look at, between two shots. Each of them looks for as long as
 * they like, so it is remembered here and not in the room. Coming back to a room skips it.
 */
export function usePhotoCheck(room: RoomState): { slot: number | null; finish: () => void } {
  const [looked, setLooked] = useState(() => kept(room));
  const count = kept(room);
  const isBetweenShots = room.phase === "framing" && !room.secret;
  return {
    slot: isBetweenShots && count > looked ? count - 1 : null,
    finish: () => setLooked(count),
  };
}

interface LiveCheckProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
  readonly reconnecting: boolean;
  readonly booth: BoothEquipment;
  readonly slot: number;
  readonly onKeep: () => void;
  readonly onLeave: () => void;
}

export function LiveCheck({
  seated,
  session,
  reconnecting,
  booth,
  slot,
  onKeep,
  onLeave,
}: LiveCheckProps) {
  const { room, seat } = seated;
  return (
    <PhotoCheck
      photos={slotPhotos(seated)}
      slot={slot}
      retakesLeft={retakesLeft(room)[slot] ?? 0}
      retakeBlocked={retakeBlocked(seated, {
        cameraReady: booth.camera.state.status === "ready",
        partnerHere: !reconnecting && Boolean(room.people[partnerOf(seat)]?.connected),
      })}
      offline={reconnecting}
      onRetake={() => session.send({ type: "retake", slot })}
      onKeep={onKeep}
      onLeave={onLeave}
    />
  );
}
