import { LOOK_TOGETHER_MS, PREPARE_MS, partnerOf } from "@shared/booth/vocabulary.ts";
import type { RoomState } from "@shared/room/state.ts";
import { useEffect, useState } from "react";
import type { LiveSession } from "../../../booth/contracts.ts";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import { PhotoCheck } from "../stages/PhotoCheck.tsx";
import { sideOf } from "./LiveFrame.tsx";
import { retakeBlocked, retakesLeft, type SeatedRoom, slotPhotos } from "./room-view.ts";

const kept = (room: RoomState): number => room.slots.filter((slot) => slot.kept).length;

interface Check {
  /** The photo this person has yet to look at, or null. */
  readonly slot: number | null;
  /** The next one starts by itself. */
  readonly isRunning: boolean;
  readonly finish: () => void;
}

/**
 * Between two shots each of them looks for as long as they like, so that is remembered here and not
 * in the room. When the room goes on by itself they look until it is time to get ready. Coming back
 * to a room skips it.
 */
export function usePhotoCheck(room: RoomState, serverNow: () => number): Check {
  const count = kept(room);
  const [looked, setLooked] = useState(count);
  const isRunning = useLookingTime(room, serverNow);
  const isBetweenShots = (room.phase === "framing" && !room.secret) || isRunning;
  return {
    slot: isBetweenShots && count > looked ? count - 1 : null,
    isRunning,
    finish: () => setLooked(count),
  };
}

/** True from the moment a photo opens the next shot until people should find their pose for it. */
function useLookingTime({ shot, countdown }: RoomState, serverNow: () => number): boolean {
  const [endedFor, setEndedFor] = useState<string | null>(null);
  const id = shot?.follows ? shot.id : null;
  const fireAt = shot?.fireAt ?? null;
  useEffect(() => {
    if (id === null || fireAt === null) return;
    const left = fireAt - PREPARE_MS - countdown * 1000 - serverNow();
    const timer = setTimeout(() => setEndedFor(id), Math.max(left, 0));
    return () => clearTimeout(timer);
  }, [id, fireAt, countdown, serverNow]);
  return id !== null && endedFor !== id;
}

interface LiveCheckProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
  readonly reconnecting: boolean;
  readonly booth: BoothEquipment;
  readonly slot: number;
  readonly isRunning: boolean;
  readonly onKeep: () => void;
  readonly onLeave: () => void;
}

export function LiveCheck({
  seated,
  session,
  reconnecting,
  booth,
  slot,
  isRunning,
  onKeep,
  onLeave,
}: LiveCheckProps) {
  const { room, seat } = seated;
  const taken = room.slots[slot]?.kept?.id;
  const mine = taken === undefined ? undefined : seated.stills.get(taken)?.[seat];
  const pause = () => session.send({ type: "pause" });
  const retake = () => {
    if (isRunning) pause();
    session.send({ type: "retake", slot });
  };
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
      ownHalf={mine && { photo: mine, side: sideOf(seat) }}
      running={isRunning ? { ms: LOOK_TOGETHER_MS, pause } : undefined}
      onRetake={retake}
      onKeep={onKeep}
      onLeave={onLeave}
    />
  );
}
