import { type CountdownSeconds, type PhotoShape, SHAPE_ASPECT } from "@shared/booth/vocabulary.ts";
import { useState } from "react";
import type { Camera } from "../../booth/contracts.ts";
import { LARGEST_HEIGHT } from "../../camera/index.ts";
import type { Stop } from "../../trip/index.ts";
import { STOPS_PER_TRIP, TRAVEL_POSES } from "../../trip/index.ts";
import { Button, ScreenTitle } from "../../ui/index.ts";
import { now, useTimedShot } from "../booth/halves/useTimedShot.ts";
import { useBoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import type { BoothPreferences } from "../booth/hooks/useBoothPreferences.ts";
import { useObjectUrl } from "../booth/hooks/useObjectUrl.ts";
import { useOwnPhotos } from "../booth/hooks/useOwnPhotos.ts";
import { useShotCount } from "../booth/hooks/useShotCount.ts";
import { useShotFeedback } from "../booth/hooks/useShotFeedback.ts";
import { AddPhotosInstead, BesideShutter } from "../booth/stages/AddPhotos.tsx";
import { BoothLayout } from "../booth/stages/BoothLayout.tsx";
import { BoothTools } from "../booth/stages/BoothTools.tsx";
import { CameraHelp } from "../booth/stages/CameraHelp.tsx";
import { Cue, ShotPosition } from "../booth/stages/Cue.tsx";
import { Dock } from "../booth/stages/Dock.tsx";
import { PhotoCheck } from "../booth/stages/PhotoCheck.tsx";
import {
  AnotherPose,
  GuideTool,
  ShapeTool,
  Timer,
  TouchUpTool,
} from "../booth/stages/PoseHelp.tsx";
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
import { useTripShape } from "./useTripShape.ts";

interface TripShootProps {
  readonly stops: readonly Stop[];
  /** The one to take again. Otherwise it is the next one. */
  readonly again?: Stop | undefined;
  readonly onKeep: (photo: Blob, shape: PhotoShape) => void;
  readonly onLeave: () => void;
}

/** Takes one photo, with the first one lying over the camera to stand inside. */
export function TripShoot({ stops, again, onKeep, onLeave }: TripShootProps) {
  const [taken, setTaken] = useState<Blob | null>(null);
  const [countdown, setCountdown] = useState<CountdownSeconds>(3);
  // The others were lined up with the first of them, so a better photo of that one lines up with them.
  const [reference] = stops.filter(({ id }) => id !== again?.id);
  const { shape, choose, cut } = useTripShape(stops);
  const [pose, setPose] = useState(0);
  const booth = useBoothEquipment({ cameraWanted: taken === null });
  const { camera, preferences } = booth;
  const opened = camera.state.status === "ready" ? camera.state.camera : null;
  const shot = useTimedShot({
    camera: opened,
    countdown,
    height: LARGEST_HEIGHT,
    aspect: SHAPE_ASPECT[shape],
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
  const first = useObjectUrl(reference?.photo ?? null);
  const slot = again ? stops.indexOf(again) : stops.length;
  const ownPhotos = useOwnPhotos({
    async putIn([file]) {
      if (file) setTaken(await cut(file));
      return null;
    },
    held: () => stops,
  });

  if (taken) {
    return (
      <PhotoCheck
        photos={photosWith(stops, slot, taken)}
        slot={slot}
        shape={shape}
        onRetake={() => setTaken(null)}
        onKeep={() => onKeep(taken, shape)}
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
        instead={<AddPhotosInstead ownPhotos={ownPhotos} />}
        onLeave={onLeave}
      />
    );
  }
  return (
    <BoothLayout
      onLeave={onLeave}
      shape={shape}
      label={<ShotPosition slot={slot} of={STOPS_PER_TRIP} />}
      tools={!count && <BoothTools booth={booth} onSwitchCamera={camera.switchFacing} />}
      cue={
        <>
          <ScreenTitle title="Same pose, new place" className="visually-hidden" />
          <Cue
            slot={slot}
            of={1}
            words={first ? "Step into your first photo" : (TRAVEL_POSES[pose] ?? "")}
            count={count}
            voice={preferences.voice}
          />
        </>
      }
      picture={
        <TripPicture
          camera={opened}
          first={first}
          isCounting={count !== null}
          isTaken={isTaken}
          preferences={preferences}
        />
      }
      controls={
        count ? (
          <Button variant="secondary" disabled={isTaken} onClick={shot.cancel}>
            Stop
          </Button>
        ) : (
          <>
            <Dock>
              {first ? (
                <GuideTool booth={booth} />
              ) : (
                <AnotherPose onSkip={() => setPose((pose + 1) % TRAVEL_POSES.length)} />
              )}
              <TouchUpTool booth={booth} />
              {choose && <ShapeTool shape={shape} onChange={choose} />}
              <Timer seconds={countdown} onChange={setCountdown} />
            </Dock>
            <BesideShutter ownPhotos={ownPhotos}>
              <SlideShutter disabled={!opened || ownPhotos.busy} onShoot={shot.start}>
                Slide to shoot
              </SlideShutter>
            </BesideShutter>
            <p role="status" className={styles.note}>
              {ownPhotos.notice ?? adviceAfter(shot.failed)}
            </p>
          </>
        )
      }
    />
  );
}

const adviceAfter = (missed: boolean): string =>
  missed
    ? "The camera missed that one. Try again when you’re ready."
    : "A friend can hold the phone. Use the same camera each time.";

interface TripPictureProps {
  readonly camera: Camera | null;
  /** The address of the photo to stand inside. */
  readonly first: string | null;
  readonly isCounting: boolean;
  readonly isTaken: boolean;
  readonly preferences: BoothPreferences;
}

function TripPicture({ camera, first, isCounting, isTaken, preferences }: TripPictureProps) {
  return (
    <WholeView guide={preferences.guide && !isCounting && !first}>
      {camera ? (
        <CameraFeed stream={camera.stream} mirrored={camera.mirrored} label="Your camera" />
      ) : (
        <HalfMessage>Your camera is starting</HalfMessage>
      )}
      {first && preferences.guide && !isTaken && (
        <img src={first} alt="Your first photo, to line up with" className={styles.ghost} />
      )}
      {preferences.grid && <GridLines />}
      {isTaken && <ShutterFlash bright={preferences.flash} />}
    </WholeView>
  );
}

const photosWith = (stops: readonly Stop[], at: number, taken: Blob): SlotPhoto[] =>
  Array.from({ length: STOPS_PER_TRIP }, (_, slot) => {
    const photo = slot === at ? taken : stops[slot]?.photo;
    return photo ? { kind: "full", photo } : "empty";
  });
