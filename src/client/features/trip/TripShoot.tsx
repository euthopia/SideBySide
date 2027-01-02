import { type CountdownSeconds, FRAME_ASPECT } from "@shared/booth/vocabulary.ts";
import { useState } from "react";
import { LARGEST_HEIGHT } from "../../camera/index.ts";
import type { Stop } from "../../trip/index.ts";
import { STOPS_PER_TRIP } from "../../trip/index.ts";
import { Button, ScreenTitle } from "../../ui/index.ts";
import { now, useTimedShot } from "../booth/halves/useTimedShot.ts";
import { useBoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useObjectUrl } from "../booth/hooks/useObjectUrl.ts";
import { useShotCount } from "../booth/hooks/useShotCount.ts";
import { useShotFeedback } from "../booth/hooks/useShotFeedback.ts";
import { BoothLayout } from "../booth/stages/BoothLayout.tsx";
import { BoothTools } from "../booth/stages/BoothTools.tsx";
import { CameraHelp } from "../booth/stages/CameraHelp.tsx";
import { Cue, ShotPosition } from "../booth/stages/Cue.tsx";
import { Dock } from "../booth/stages/Dock.tsx";
import { PhotoCheck } from "../booth/stages/PhotoCheck.tsx";
import { GuideTool, Timer, TouchUpTool } from "../booth/stages/PoseHelp.tsx";
import type { SlotPhoto } from "../booth/stages/ShotRow.tsx";
import { SlideShutter } from "../booth/stages/SlideShutter.tsx";
import {
  CameraFeed,
  GridLines,
  HalfMessage,
  ShutterFlash,
  WholeView,
} from "../booth/stages/Viewfinder.tsx";
import styles from "./trip.module.css";

interface TripShootProps {
  readonly stops: readonly Stop[];
  readonly onKeep: (photo: Blob) => void;
  readonly onLeave: () => void;
}

/** Takes one photo, with the first one lying over the camera to stand inside. */
export function TripShoot({ stops, onKeep, onLeave }: TripShootProps) {
  const [taken, setTaken] = useState<Blob | null>(null);
  const [countdown, setCountdown] = useState<CountdownSeconds>(3);
  const booth = useBoothEquipment({ cameraWanted: taken === null });
  const { camera, preferences } = booth;
  const opened = camera.state.status === "ready" ? camera.state.camera : null;
  const shot = useTimedShot({
    camera: opened,
    countdown,
    height: LARGEST_HEIGHT,
    aspect: FRAME_ASPECT,
    onTaken: (photo) => {
      shot.cancel();
      setTaken(photo);
    },
  });
  const shotCount = useShotCount(shot.shotAt, countdown, now);
  const count = shot.shotAt === null ? null : shotCount;
  const isTaken = count?.kind === "taken";
  useShotFeedback(count, booth.feedback);
  // Always the first one, so small differences never add up along the way.
  const first = useObjectUrl(stops[0]?.photo ?? null);
  const slot = stops.length;

  if (taken) {
    return (
      <PhotoCheck
        photos={photosWith(stops, taken)}
        slot={slot}
        onRetake={() => setTaken(null)}
        onKeep={() => onKeep(taken)}
        onLeave={onLeave}
      />
    );
  }
  if (camera.state.status === "failed") {
    return (
      <CameraHelp
        fault={camera.state.fault}
        onRetry={camera.retry}
        continueAt="/trip"
        onLeave={onLeave}
      />
    );
  }
  return (
    <BoothLayout
      onLeave={onLeave}
      label={<ShotPosition slot={slot} of={STOPS_PER_TRIP} />}
      tools={!count && <BoothTools booth={booth} onSwitchCamera={camera.switchFacing} />}
      cue={
        <>
          <ScreenTitle title="Same pose, new place" className="visually-hidden" />
          <Cue
            slot={slot}
            of={1}
            words={first ? "Step into your first photo" : "Strike a pose you’ll remember"}
            count={count}
            voice={preferences.voice}
          />
        </>
      }
      picture={
        <WholeView guide={preferences.guide && !count && !first}>
          {opened ? (
            <CameraFeed stream={opened.stream} mirrored={opened.mirrored} label="Your camera" />
          ) : (
            <HalfMessage>Your camera is starting</HalfMessage>
          )}
          {first && preferences.guide && !isTaken && (
            <img src={first} alt="Your first photo, to line up with" className={styles.ghost} />
          )}
          {preferences.grid && <GridLines />}
          {isTaken && <ShutterFlash bright={preferences.flash} />}
        </WholeView>
      }
      controls={
        count ? (
          <Button variant="secondary" disabled={isTaken} onClick={shot.cancel}>
            Stop
          </Button>
        ) : (
          <>
            <Dock>
              <GuideTool booth={booth} />
              <TouchUpTool booth={booth} />
              <Timer seconds={countdown} onChange={setCountdown} />
            </Dock>
            <SlideShutter disabled={!opened} onShoot={shot.start}>
              Slide to shoot
            </SlideShutter>
            <p role="status" className={styles.note}>
              {shot.failed
                ? "The camera missed that one. Try again when you’re ready."
                : "A friend can hold the phone. Use the same camera each time."}
            </p>
          </>
        )
      }
    />
  );
}

const photosWith = (stops: readonly Stop[], taken: Blob): SlotPhoto[] =>
  Array.from({ length: STOPS_PER_TRIP }, (_, slot) => {
    const photo = slot === stops.length ? taken : stops[slot]?.photo;
    return photo ? { kind: "full", photo } : "empty";
  });
