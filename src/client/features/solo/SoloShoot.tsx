import { Pause } from "lucide-react";
import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import { Button, ScreenTitle } from "../../ui/index.ts";
import type { BoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { usePoseCoach } from "../booth/hooks/usePoseCoach.ts";
import { useShotCount } from "../booth/hooks/useShotCount.ts";
import { useShotFeedback } from "../booth/hooks/useShotFeedback.ts";
import { BoothLayout } from "../booth/stages/BoothLayout.tsx";
import { BoothTools } from "../booth/stages/BoothTools.tsx";
import { CoachTip } from "../booth/stages/CoachTip.tsx";
import { Cue, ShotPosition } from "../booth/stages/Cue.tsx";
import { PoseHelp } from "../booth/stages/PoseHelp.tsx";
import { PrivacyNote } from "../booth/stages/PrivacyNote.tsx";
import { ShootingSettings } from "../booth/stages/ShootingSettings.tsx";
import { ShotRow } from "../booth/stages/ShotRow.tsx";
import { SwitchRow } from "../booth/stages/SwitchRow.tsx";
import { CameraFeed, HalfMessage, ShutterFlash, WholeView } from "../booth/stages/Viewfinder.tsx";
import styles from "./SoloShoot.module.css";
import { soloCurrentSlot, soloSlotPhotos } from "./solo-view.ts";

interface SoloShootProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly booth: BoothEquipment;
  readonly onLeave: () => void;
}

/** The clock the solo session schedules its shutter on. */
const now = () => performance.now();

/** Lining up and the four exposures with one camera filling the frame. */
export function SoloShoot({ snapshot, session, booth, onLeave }: SoloShootProps) {
  const { camera, preferences } = booth;
  const { shot } = snapshot;
  const slot = soloCurrentSlot(snapshot);
  const shotCount = useShotCount(shot?.fireAt ?? null, snapshot.countdown, now);
  const count = shot ? shotCount : null;
  const isTaken = count?.kind === "taken";
  useShotFeedback(count, booth.feedback);
  const openCamera = camera.state.status === "ready" ? camera.state.camera : null;

  // It follows one person, so it has nothing useful to say to a group.
  const canCoach = !snapshot.group;
  const coaching = usePoseCoach({
    active: preferences.coach && canCoach && (!count || count.kind === "pose"),
    camera: camera.state,
    promptId: snapshot.prompts[slot],
    place: "whole",
  });

  return (
    <BoothLayout
      onLeave={onLeave}
      label={<ShotPosition slot={slot} />}
      tools={!shot && <BoothTools booth={booth} onSwitchCamera={camera.switchFacing} />}
      cue={
        <>
          <ScreenTitle title={shot ? "Taking photos" : "Line up"} className="visually-hidden" />
          <Cue
            slot={slot}
            promptId={snapshot.prompts[slot]}
            count={count}
            voice={booth.preferences.voice}
            onSkipPrompt={shot ? undefined : () => session.skipPrompt(slot)}
          >
            <PoseHelp booth={booth} canCoach={canCoach} />
          </Cue>
        </>
      }
      picture={
        <WholeView guide={preferences.guide && !shot}>
          {openCamera ? (
            <CameraFeed
              stream={openCamera.stream}
              mirrored={openCamera.mirrored}
              label="Your camera"
            />
          ) : (
            <HalfMessage>Your camera is starting</HalfMessage>
          )}
          {coaching && <CoachTip {...coaching} />}
          {isTaken && <ShutterFlash key={shot?.fireAt} bright={preferences.flash} />}
        </WholeView>
      }
      controls={
        shot ? (
          <>
            <ShotRow photos={soloSlotPhotos(snapshot.photos)} current={slot} />
            <Button
              variant="secondary"
              icon={<Pause size={20} strokeWidth={1.5} aria-hidden />}
              disabled={isTaken}
              onClick={session.pause}
            >
              Pause
            </Button>
          </>
        ) : (
          <SoloSettings snapshot={snapshot} session={session} canStart={openCamera !== null} />
        )
      }
    />
  );
}

interface SoloSettingsProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly canStart: boolean;
}

function SoloSettings({ snapshot, session, canStart }: SoloSettingsProps) {
  return (
    <>
      <ShootingSettings
        countdown={snapshot.countdown}
        mood={snapshot.mood}
        onCountdown={session.setCountdown}
        onMood={session.setMood}
      />
      <SwitchRow
        label="There’s more than one of us"
        hint="Adds poses for groups."
        checked={snapshot.group}
        onChange={session.setGroup}
      />
      <Button disabled={!canStart} onClick={session.start}>
        {snapshot.photos[0] ? "Carry on" : "Start"}
      </Button>
      {snapshot.captureFailed ? (
        <p role="status" className={styles.missed}>
          The camera missed that one. Carry on when you’re ready.
        </p>
      ) : (
        <PrivacyNote mode="solo" />
      )}
    </>
  );
}
