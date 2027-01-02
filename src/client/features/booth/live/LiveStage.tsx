import type { RoomStep } from "@shared/ledger/protocol.ts";
import { linkToSeat, savedSeat } from "../../../api/index.ts";
import type { LiveSession, LiveSnapshot } from "../../../booth/contracts.ts";
import { LoadingScreen } from "../../../ui/index.ts";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import type { StripPrints } from "../hooks/useStripPrints.ts";
import { CameraHelp } from "../stages/CameraHelp.tsx";
import { Doorstep } from "./Doorstep.tsx";
import { Ending } from "./Ending.tsx";
import { LineUp } from "./LineUp.tsx";
import { LiveCheck, usePhotoCheck } from "./LiveCheck.tsx";
import { LiveDecorate } from "./LiveDecorate.tsx";
import { LiveKeep } from "./LiveKeep.tsx";
import { LiveReview } from "./LiveReview.tsx";
import { Lobby } from "./Lobby.tsx";
import { partnerName, type SeatedRoom } from "./room-view.ts";
import type { Invitation } from "./useInvitation.ts";

interface LiveStageProps {
  readonly snapshot: LiveSnapshot;
  /** Null until this person has a seat in the room. */
  readonly seated: SeatedRoom | null;
  readonly session: LiveSession;
  readonly invitation: Invitation;
  readonly hostName: string | null;
  readonly booth: BoothEquipment;
  readonly prints: StripPrints;
  readonly countStep: (step: RoomStep) => void;
  readonly onReopen: () => void;
  readonly onCancelKnock: () => void;
  readonly onLeave: () => void;
  /** Goes home and keeps the seat, for somebody who never got as far as the room. */
  readonly onStepOut: () => void;
  readonly onMakeAnother: () => void;
}

/** Picks the one screen that fits where the session is. */
export function LiveStage(props: LiveStageProps) {
  const { snapshot, seated, session, booth, prints, onLeave } = props;
  const { status } = snapshot;
  const camera = booth.camera.state;

  // A finished strip outlives its room, because it is already on this device.
  if (seated?.room.phase === "finished" && (status.kind !== "ended" || prints.strip.blob)) {
    return (
      <LiveKeep
        seated={seated}
        session={session}
        prints={prints}
        booth={booth}
        countStep={props.countStep}
        reconnecting={status.kind === "reconnecting"}
        ending={status.kind === "ended" ? status.because : null}
        onLeave={onLeave}
        onMakeAnother={props.onMakeAnother}
        inviteKey={props.invitation.current?.inviteKey}
      />
    );
  }
  if (status.kind === "ended") {
    return (
      <Ending
        because={status.because}
        partnerName={seated && partnerName(seated)}
        onReopen={props.onReopen}
      />
    );
  }
  if (camera.status === "failed" && seated?.room.phase !== "review") {
    const ownSeat = savedSeat.load();
    return (
      <CameraHelp
        fault={camera.fault}
        onRetry={booth.camera.retry}
        continueAt={ownSeat ? linkToSeat(ownSeat) : "/code"}
        onLeave={onLeave}
      />
    );
  }
  // Whoever loses the connection before they have a seat was still at the door.
  if (status.kind === "knocking" || (status.kind === "reconnecting" && !seated)) {
    return <Doorstep camera={camera} hostName={props.hostName} onCancel={props.onCancelKnock} />;
  }
  return seated ? (
    <SeatedStage {...props} seated={seated} />
  ) : (
    <LoadingScreen title="Opening the booth" inBooth onLeave={props.onStepOut} />
  );
}

function SeatedStage({
  snapshot,
  seated,
  session,
  invitation,
  booth,
  prints,
  onLeave,
}: LiveStageProps & { readonly seated: SeatedRoom }) {
  const shared = { seated, session, reconnecting: snapshot.status.kind === "reconnecting" };
  const { room } = seated;
  const inviteKey = invitation.current?.inviteKey;

  const checking = usePhotoCheck(room, session.serverNow);
  if (room.phase === "framing" && room.slots.some((slot) => slot.challenger)) {
    return <LiveReview {...shared} booth={booth} onLeave={onLeave} />;
  }
  if (checking.slot !== null) {
    return (
      <LiveCheck
        {...shared}
        booth={booth}
        slot={checking.slot}
        isRunning={checking.isRunning}
        onKeep={checking.finish}
        onLeave={onLeave}
      />
    );
  }

  switch (room.phase) {
    case "waiting":
      return (
        <Lobby
          room={room}
          invitation={invitation}
          booth={booth}
          reconnecting={shared.reconnecting}
          onAdmit={(knockId) => session.send({ type: "admit", knockId })}
          onTurnAway={(knockId) => session.send({ type: "turn-away", knockId })}
          onLeave={onLeave}
        />
      );
    case "framing":
    case "shooting":
      return (
        <LineUp
          {...shared}
          partner={snapshot.partner}
          booth={booth}
          inviteKey={inviteKey}
          onLeave={onLeave}
        />
      );
    case "review":
      return <LiveReview {...shared} booth={booth} onLeave={onLeave} />;
    case "decorating":
    case "finished":
      return <LiveDecorate {...shared} strip={prints.strip} />;
  }
}
