import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import type { BoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import type { OwnPhotos } from "../booth/hooks/useOwnPhotos.ts";
import { AddPhotos } from "../booth/stages/AddPhotos.tsx";
import { BoothTools } from "../booth/stages/BoothTools.tsx";
import { type RetakeComparison, ReviewStage } from "../booth/stages/ReviewStage.tsx";
import { soloSlotPhotos, wholePhoto } from "./solo-view.ts";

interface SoloReviewProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly booth: BoothEquipment;
  readonly ownPhotos: OwnPhotos;
  readonly onLeave: () => void;
}

export function SoloReview({ snapshot, session, booth, ownPhotos, onLeave }: SoloReviewProps) {
  const cameraIsReady = booth.camera.state.status === "ready";
  return (
    <ReviewStage
      photos={soloSlotPhotos(snapshot.photos)}
      shape={snapshot.shape}
      comparison={comparisonOf(snapshot)}
      retakeBlocked={cameraIsReady ? null : "Your camera needs to be on for this"}
      notice={
        ownPhotos.notice ??
        (snapshot.captureFailed ? "The camera missed that one. Try it again." : null)
      }
      tools={<BoothTools booth={booth} />}
      onLeave={onLeave}
      onRetake={session.retake}
      busy={ownPhotos.busy}
      replaceWith={(slot) => (
        <AddPhotos
          label="Use my own photo"
          look="icon"
          busy={ownPhotos.busy}
          onAdd={(files) => ownPhotos.add(files, slot)}
        />
      )}
      onJudge={session.judgeRetake}
      onContinue={session.continueToDecorate}
    />
  );
}

function comparisonOf({ challenger, photos }: SoloSnapshot): RetakeComparison | null {
  const kept = challenger && photos[challenger.slot];
  if (!challenger || !kept) return null;
  return {
    slot: challenger.slot,
    kept: wholePhoto(kept),
    challenger: wholePhoto(challenger.photo),
    chosen: false,
    standing: "Switch between them, then choose.",
  };
}
