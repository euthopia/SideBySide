import type { RoomStep } from "@shared/ledger/protocol.ts";
import type { InviteDetails, RoomCredentials } from "@shared/room/protocol.ts";
import type { RoomPhase } from "@shared/room/state.ts";
import { useState } from "react";
import { useLocation } from "wouter";
import { savedSeat, trackRoom } from "../../../api/index.ts";
import type { LiveSession, LiveSnapshot } from "../../../booth/contracts.ts";
import { useObservable } from "../../../booth/observable.ts";
import { useBoothEquipment } from "../hooks/useBoothEquipment.ts";
import { useConfirmLeaving } from "../hooks/useConfirmLeaving.ts";
import { useSessionCamera } from "../hooks/useSessionCamera.ts";
import { useStripPrints } from "../hooks/useStripPrints.ts";
import { LeaveDialog } from "../stages/LeaveDialog.tsx";
import { LiveStage } from "./LiveStage.tsx";
import { ReconnectingBanner } from "./ReconnectingBanner.tsx";
import { liveStripContent, partnerName, type SeatedRoom } from "./room-view.ts";
import { useClearSeatWhenOver } from "./useClearSeatWhenOver.ts";
import { useInvitation } from "./useInvitation.ts";
import { useLiveMilestones } from "./useLiveMilestones.ts";

interface LiveRoomProps {
  readonly session: LiveSession;
  readonly credentials: RoomCredentials;
  readonly invite: InviteDetails | null;
  readonly hostName: string | null;
  readonly onReopen: () => void;
}

/** Follows one session from the door to the last save, and keeps what every stage shares. */
export function LiveRoom({ session, credentials, invite, hostName, onReopen }: LiveRoomProps) {
  const snapshot = useObservable(session);
  const { status } = snapshot;
  const seated = seatedRoom(snapshot);
  const isOver = status.kind === "ended";
  const stripIsShown = Boolean(seated && showsStrip(seated.room.phase));

  // The camera light goes off as soon as the photos are chosen.
  const booth = useBoothEquipment({ cameraWanted: !isOver && !stripIsShown });
  useSessionCamera(session, booth.camera.state);
  const prints = useStripPrints(seated && stripIsShown ? liveStripContent(seated) : null, {
    isDraft: seated?.room.phase === "decorating",
  });
  const invitation = useInvitation(credentials, invite);
  const countStep = (step: RoomStep) => trackRoom(credentials, step);
  useLiveMilestones(snapshot, booth.camera.state, countStep);
  useClearSeatWhenOver(credentials.roomId, status);

  const [leaving, setLeaving] = useState<"to-start" | "to-invite" | null>(null);
  const hasPhotos = Boolean(seated?.room.slots.some((slot) => slot.kept));
  useConfirmLeaving(!isOver && hasPhotos, () => setLeaving("to-start"));
  const [, navigate] = useLocation();
  const leaveFor = (path: string) => {
    session.leave();
    // Moving on removes this screen before the ending could be noticed here.
    savedSeat.forget(credentials.roomId);
    navigate(path);
  };

  return (
    <>
      {status.kind === "reconnecting" && <ReconnectingBanner />}
      <LiveStage
        snapshot={snapshot}
        seated={seated}
        session={session}
        invitation={invitation}
        hostName={hostName}
        booth={booth}
        prints={prints}
        countStep={countStep}
        onReopen={onReopen}
        onCancelKnock={() => leaveFor("/")}
        onStepOut={() => navigate("/")}
        onLeave={() => (isOver ? navigate("/") : setLeaving("to-start"))}
        onMakeAnother={() => (isOver ? navigate("/invite") : setLeaving("to-invite"))}
      />
      <LeaveDialog
        open={leaving !== null}
        onStay={() => setLeaving(null)}
        onLeave={() => leaveFor(leaving === "to-invite" ? "/invite" : "/")}
      >
        {consequenceOfLeaving(seated)}
      </LeaveDialog>
    </>
  );
}

const seatedRoom = ({ seat, room, stills, lost }: LiveSnapshot): SeatedRoom | null =>
  seat && room ? { seat, room, stills, lost } : null;

const showsStrip = (phase: RoomPhase): boolean => phase === "decorating" || phase === "finished";

function consequenceOfLeaving(seated: SeatedRoom | null): string {
  if (!seated) return "You can open the invitation again later.";
  if (seated.room.phase === "waiting") {
    return "The booth closes and its invitation stops working.";
  }
  const closes = `The booth closes for you and ${partnerName(seated)}.`;
  return seated.room.phase === "finished"
    ? `${closes} Save your strip first if you want to keep it.`
    : `${closes} The photos you’ve taken together will be lost.`;
}
