import { LOOK_MS } from "@shared/booth/vocabulary.ts";
import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import type { BoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { PhotoCheck } from "../booth/stages/PhotoCheck.tsx";
import { soloRetakesLeft, soloSlotPhotos } from "./solo-view.ts";

interface SoloCheckProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly booth: BoothEquipment;
  readonly check: NonNullable<SoloSnapshot["check"]>;
  readonly onLeave: () => void;
}

export function SoloCheck({ snapshot, session, booth, check, onLeave }: SoloCheckProps) {
  return (
    <PhotoCheck
      photos={soloSlotPhotos(snapshot.photos)}
      slot={check.slot}
      retakesLeft={soloRetakesLeft(snapshot)[check.slot] ?? 0}
      retakeBlocked={
        booth.camera.state.status === "ready" ? null : "Your camera needs to be on for another one"
      }
      running={check.until === null ? undefined : { ms: LOOK_MS, pause: session.pause }}
      onRetake={() => session.retake(check.slot)}
      onKeep={session.keep}
      onLeave={onLeave}
    />
  );
}
