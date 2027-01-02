import { partnerOf } from "@shared/booth/vocabulary.ts";
import type { LiveSession } from "../../../booth/contracts.ts";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import { BoothTools } from "../stages/BoothTools.tsx";
import { type RetakeComparison, ReviewStage } from "../stages/ReviewStage.tsx";
import {
  noticeText,
  partnerName,
  retakesLeft,
  type SeatedRoom,
  slotPhotos,
  takePhoto,
} from "./room-view.ts";

interface LiveReviewProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
  readonly reconnecting: boolean;
  readonly booth: BoothEquipment;
  readonly onLeave: () => void;
}

export function LiveReview({ seated, session, reconnecting, booth, onLeave }: LiveReviewProps) {
  const { room, seat } = seated;
  const name = partnerName(seated);
  const challenged = room.slots.findIndex((slot) => slot.challenger);
  const challenger = room.slots[challenged]?.challenger;

  // Once they have gone back for another try, there is no secret left to keep.
  const unveil = room.secret && room.slots.every(({ retakesUsed }) => retakesUsed === 0);

  const judge = (accept: boolean) => {
    if (!challenger) return;
    session.send({ type: "judge-retake", slot: challenged, takeId: challenger.id, accept });
  };

  return (
    <ReviewStage
      photos={slotPhotos(seated)}
      retakesLeft={retakesLeft(room)}
      comparison={comparisonOf(seated, challenged)}
      retakeBlocked={retakeBlocked({
        cameraReady: booth.camera.state.status === "ready",
        partnerHere: !reconnecting && Boolean(room.people[partnerOf(seat)]?.connected),
        name,
      })}
      notice={
        noticeText(seated) ?? (unveil ? `Now see what ${name} did. Tap each one to open it.` : null)
      }
      unveil={unveil}
      tools={<BoothTools booth={booth} />}
      offline={reconnecting}
      onLeave={onLeave}
      onRetake={(slot) => session.send({ type: "retake", slot })}
      onJudge={judge}
      onContinue={() => session.send({ type: "continue-to-decorate" })}
    />
  );
}

function comparisonOf(seated: SeatedRoom, slot: number): RetakeComparison | null {
  const { room, seat, stills } = seated;
  const { kept, challenger, challengerVotes = [] } = room.slots[slot] ?? {};
  if (!kept || !challenger) return null;
  const chosen = challengerVotes.includes(seat);
  return {
    slot,
    kept: takePhoto(kept, stills),
    challenger: takePhoto(challenger, stills),
    chosen,
    standing: standingOf(partnerName(seated), chosen, challengerVotes.includes(partnerOf(seat))),
  };
}

function standingOf(name: string, chosen: boolean, partnerChose: boolean): string {
  if (chosen) return `You chose the new one. Waiting for ${name}.`;
  if (partnerChose) return `${name} prefers the new one. It needs you both.`;
  return "The new one is used only if you both choose it.";
}

function retakeBlocked(now: {
  cameraReady: boolean;
  partnerHere: boolean;
  name: string;
}): string | null {
  if (!now.partnerHere) return `Possible again once ${now.name} is back`;
  return now.cameraReady ? null : "Your camera needs to be on for this";
}
