import { COUNTDOWN_SECONDS, type CountdownSeconds, type Seat } from "@shared/booth/vocabulary.ts";
import { type ReactNode, useState } from "react";
import { Button, ScreenTitle } from "../../../ui/index.ts";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import { usePoseCoach } from "../hooks/usePoseCoach.ts";
import { useShotCount } from "../hooks/useShotCount.ts";
import { useShotFeedback } from "../hooks/useShotFeedback.ts";
import { OwnHalf, SeamGuide, SeatedFrame, sideOf } from "../live/LiveFrame.tsx";
import { BoothLayout } from "../stages/BoothLayout.tsx";
import { BoothTools } from "../stages/BoothTools.tsx";
import { CameraHelp } from "../stages/CameraHelp.tsx";
import { ChoiceRow } from "../stages/ChoiceRow.tsx";
import { Cue } from "../stages/Cue.tsx";
import { PoseHelp } from "../stages/PoseHelp.tsx";
import { ShutterFlash } from "../stages/Viewfinder.tsx";
import { now, useTimedShot } from "./useTimedShot.ts";

/** Enough for a print that fills a page. */
const FULL_HEIGHT = 1080;

interface TakeHalfProps {
  readonly seat: Seat;
  readonly promptId: string;
  readonly height?: number;
  readonly booth: BoothEquipment;
  /** What fills the other person's side: their half, or an empty place for it. */
  readonly other: ReactNode;
  /** Where to carry on in another browser if this one cannot open the camera. */
  readonly continueAt: string;
  readonly note: string;
  readonly onTaken: (photo: Blob) => void;
  readonly onLeave: () => void;
}

/** One half of a picture, lined up and taken on a timer. */
export function TakeHalf(props: TakeHalfProps) {
  const {
    seat,
    promptId,
    height = FULL_HEIGHT,
    booth,
    other,
    continueAt,
    note,
    onTaken,
    onLeave,
  } = props;
  const { camera, preferences } = booth;
  const [countdown, setCountdown] = useState<CountdownSeconds>(3);
  const opened = camera.state.status === "ready" ? camera.state.camera : null;
  const shot = useTimedShot({ camera: opened, countdown, height, onTaken });
  const shotCount = useShotCount(shot.shotAt, countdown, now);
  const count = shot.shotAt === null ? null : shotCount;
  const isTaken = count?.kind === "taken";
  useShotFeedback(count, booth.feedback);
  const coaching = usePoseCoach({
    active: preferences.coach && (!count || count.kind === "pose"),
    camera: camera.state,
    promptId,
    place: sideOf(seat),
  });

  if (camera.state.status === "failed") {
    return (
      <CameraHelp
        fault={camera.state.fault}
        onRetry={camera.retry}
        continueAt={continueAt}
        onLeave={onLeave}
      />
    );
  }

  return (
    <BoothLayout
      onLeave={onLeave}
      tools={!count && <BoothTools booth={booth} onSwitchCamera={camera.switchFacing} />}
      cue={
        <>
          <ScreenTitle title="Take your half" className="visually-hidden" />
          <Cue slot={0} of={1} promptId={promptId} count={count} voice={preferences.voice}>
            <PoseHelp booth={booth} />
          </Cue>
        </>
      }
      picture={
        <SeatedFrame
          seat={seat}
          guide={preferences.guide && !count}
          mine={<OwnHalf seat={seat} camera={camera.state} coaching={coaching} />}
          theirs={other}
        >
          {preferences.guide && !isTaken && <SeamGuide promptId={promptId} />}
          {isTaken && <ShutterFlash bright={preferences.flash} />}
        </SeatedFrame>
      }
      controls={
        count ? (
          <Button variant="secondary" disabled={isTaken} onClick={shot.cancel}>
            Stop
          </Button>
        ) : (
          <>
            <ChoiceRow
              legend="Seconds before the photo"
              legendHidden
              options={COUNTDOWN_SECONDS.map((value) => ({ value, label: `${value}s` }))}
              value={countdown}
              onChange={setCountdown}
            />
            <Button disabled={!opened} onClick={shot.start}>
              Take my half
            </Button>
            <p role="status">
              {shot.failed ? "The camera missed that one. Try again when you’re ready." : note}
            </p>
          </>
        )
      }
    />
  );
}
