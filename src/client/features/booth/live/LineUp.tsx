import { partnerOf } from "@shared/booth/vocabulary.ts";
import { Pause } from "lucide-react";
import { useEffect } from "react";
import type { LiveSession, PartnerView } from "../../../booth/contracts.ts";
import { Button, ScreenTitle } from "../../../ui/index.ts";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import { type PoseCoaching, usePoseCoach } from "../hooks/usePoseCoach.ts";
import { useShotCount } from "../hooks/useShotCount.ts";
import { useShotFeedback } from "../hooks/useShotFeedback.ts";
import { BoothLayout } from "../stages/BoothLayout.tsx";
import { BoothTools } from "../stages/BoothTools.tsx";
import { Cue, ShotPosition } from "../stages/Cue.tsx";
import { ClosedCurtain } from "../stages/Curtain.tsx";
import { Dock } from "../stages/Dock.tsx";
import { MoodField } from "../stages/MoodField.tsx";
import { AnotherPose, CoachTool, Timer, TouchUpTool } from "../stages/PoseHelp.tsx";
import { ShotRow, type SlotPhoto } from "../stages/ShotRow.tsx";
import { GridLines, ShutterFlash } from "../stages/Viewfinder.tsx";
import { FramingControls } from "./FramingControls.tsx";
import { OwnHalf, PartnerHalf, SeamGuide, SeatedFrame, sideOf } from "./LiveFrame.tsx";
import { ReportLink } from "./ReportLink.tsx";
import { currentSlot, partnerName, type SeatedRoom, slotPhotos } from "./room-view.ts";
import { SecretPose } from "./SecretPose.tsx";

interface LineUpProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
  readonly partner: PartnerView;
  readonly reconnecting: boolean;
  readonly booth: BoothEquipment;
  readonly inviteKey: string | undefined;
  readonly onLeave: () => void;
}

/**
 * Lining up and the four exposures. One component for both, so the two camera views never move or
 * restart between the last "ready" and the last shutter.
 */
export function LineUp({
  seated,
  session,
  partner,
  reconnecting,
  booth,
  inviteKey,
  onLeave,
}: LineUpProps) {
  const { room, seat } = seated;
  const { camera } = booth;
  const { shot } = room;
  const slot = currentSlot(room);
  const shotCount = useShotCount(shot?.fireAt ?? null, room.countdown, session.serverNow);
  // A lost connection stops the count here; the room cancels the shot for the other person too.
  const count = shot && !reconnecting ? shotCount : null;
  useShotFeedback(count, booth.feedback);

  const ready = room.people[seat]?.ready ?? false;
  useUnreadyOnTurn(ready && !shot, session);
  const switchCamera = () => {
    if (ready) session.send({ type: "set-ready", ready: false });
    camera.switchFacing();
  };

  const promptId = room.prompts[slot];
  const isTaken = count?.kind === "taken";
  // Quiet from the first number on, so nothing competes with the shutter.
  const coaching = usePoseCoach({
    active: booth.preferences.coach && (!count || count.kind === "pose"),
    camera: camera.state,
    promptId,
    place: sideOf(seat),
  });

  return (
    <BoothLayout
      onLeave={onLeave}
      label={<ShotPosition slot={slot} />}
      offline={reconnecting}
      tools={
        !shot && (
          <BoothTools booth={booth} onSwitchCamera={switchCamera}>
            {seat === "host" && (
              <MoodField
                mood={room.mood}
                onChange={(mood) => session.send({ type: "set-mood", mood })}
              />
            )}
            <ReportLink inviteKey={inviteKey} />
          </BoothTools>
        )
      }
      cue={
        <>
          <ScreenTitle title={shot ? "Taking photos" : "Line up"} className="visually-hidden" />
          <Cue slot={slot} promptId={promptId} count={count} voice={booth.preferences.voice} />
        </>
      }
      picture={
        <JoinedPreview
          seated={seated}
          partner={partner}
          reconnecting={reconnecting}
          booth={booth}
          isTaken={isTaken}
          coaching={coaching}
        />
      }
      controls={
        shot ? (
          <>
            <ShotRow photos={photosWhileShooting(seated)} current={slot} />
            <Button
              variant="secondary"
              icon={<Pause size={20} strokeWidth={1.5} aria-hidden />}
              disabled={isTaken}
              onClick={() => session.send({ type: "pause" })}
            >
              Pause
            </Button>
          </>
        ) : (
          <>
            <Dock>
              <AnotherPose onSkip={() => session.send({ type: "skip-prompt", slot })} />
              <CoachTool booth={booth} />
              <TouchUpTool booth={booth} />
              {seat === "host" && (
                <>
                  <SecretPose seated={seated} session={session} />
                  <Timer
                    seconds={room.countdown}
                    onChange={(seconds) => session.send({ type: "set-countdown", seconds })}
                  />
                </>
              )}
            </Dock>
            <FramingControls
              seated={seated}
              session={session}
              canBeReady={camera.state.status === "ready"}
            />
          </>
        )
      }
    />
  );
}

type JoinedPreviewProps = Omit<LineUpProps, "session" | "inviteKey" | "onLeave"> & {
  readonly isTaken: boolean;
  readonly coaching: PoseCoaching | null;
};

/** Both cameras as they will print, with the guides and the shutter over them. */
function JoinedPreview({
  seated,
  partner,
  reconnecting,
  booth,
  isTaken,
  coaching,
}: JoinedPreviewProps) {
  const { room, seat } = seated;
  const { shot } = room;
  const { guide, grid, flash } = booth.preferences;
  const partnerConnected = room.people[partnerOf(seat)]?.connected ?? false;
  const promptId = room.prompts[currentSlot(room)];

  return (
    <SeatedFrame
      seat={seat}
      guide={guide && !shot}
      mine={<OwnHalf seat={seat} camera={booth.camera.state} coaching={coaching} />}
      theirs={
        room.secret && shot && partnerConnected ? (
          <ClosedCurtain>{partnerName(seated)}’s pose is a secret</ClosedCurtain>
        ) : (
          <PartnerHalf
            seat={seat}
            view={partner}
            name={partnerName(seated)}
            frozen={reconnecting || !partnerConnected}
          />
        )
      }
    >
      {grid && <GridLines />}
      {guide && promptId && !isTaken && <SeamGuide promptId={promptId} />}
      {isTaken && <ShutterFlash key={shot?.id} bright={flash} />}
    </SeatedFrame>
  );
}

/** In Secret Pose the row only shows how far along they are. */
const photosWhileShooting = (seated: SeatedRoom): SlotPhoto[] =>
  slotPhotos(seated).map((photo) => (seated.room.secret && photo !== "empty" ? "secret" : photo));

/** Turning the phone changes the crop, so what someone agreed to is no longer what is framed. */
function useUnreadyOnTurn(ready: boolean, session: LiveSession): void {
  useEffect(() => {
    if (!ready) return;
    const portrait = window.matchMedia("(orientation: portrait)");
    const unready = () => session.send({ type: "set-ready", ready: false });
    portrait.addEventListener("change", unready);
    return () => portrait.removeEventListener("change", unready);
  }, [ready, session]);
}
