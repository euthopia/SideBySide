import { COUNTDOWN_SECONDS, type CountdownSeconds, type Seat } from "@shared/booth/vocabulary.ts";
import { type ReactNode, useState } from "react";
import { Button, ScreenTitle } from "../../ui/index.ts";
import type { BoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { usePoseCoach } from "../booth/hooks/usePoseCoach.ts";
import { useShotCount } from "../booth/hooks/useShotCount.ts";
import { useShotFeedback } from "../booth/hooks/useShotFeedback.ts";
import { OwnHalf, SeamGuide, SeatedFrame, sideOf } from "../booth/live/LiveFrame.tsx";
import { BoothLayout } from "../booth/stages/BoothLayout.tsx";
import { BoothTools } from "../booth/stages/BoothTools.tsx";
import { CameraHelp } from "../booth/stages/CameraHelp.tsx";
import { ChoiceRow } from "../booth/stages/ChoiceRow.tsx";
import { Cue } from "../booth/stages/Cue.tsx";
import { PoseHelp } from "../booth/stages/PoseHelp.tsx";
import { ShutterFlash } from "../booth/stages/Viewfinder.tsx";
import { now, useTimedShot } from "./useTimedShot.ts";

export const HEART_POSE = "half-a-heart";

interface TakeHalfProps {
  readonly seat: Seat;
  readonly booth: BoothEquipment;
  /** What fills the other person's side: their half, or an empty place for it. */
  readonly other: ReactNode;
  /** Where to carry on in another browser if this one cannot open the camera. */
  readonly continueAt: string;
  readonly note: string;
  readonly onTaken: (photo: Blob) => void;
  readonly onLeave: () => void;
}

/** One half of a heart, lined up and taken on a timer. */
export function TakeHalf(props: TakeHalfProps) {
  const { seat, booth, other, continueAt, note, onTaken, onLeave } = props;
  const { camera, preferences } = booth;
  const [countdown, setCountdown] = useState<CountdownSeconds>(3);
  const opened = camera.state.status === "ready" ? camera.state.camera : null;
  const shot = useTimedShot({ camera: opened, countdown, onTaken });
  const shotCount = useShotCount(shot.shotAt, countdown, now);
  const count = shot.shotAt === null ? null : shotCount;
  const isTaken = count?.kind === "taken";
  useShotFeedback(count, booth.feedback);
  const coaching = usePoseCoach({
    active: preferences.coach && (!count || count.kind === "pose"),
    camera: camera.state,
    promptId: HEART_POSE,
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
          <Cue slot={0} of={1} promptId={HEART_POSE} count={count} voice={preferences.voice}>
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
          {preferences.guide && !isTaken && <SeamGuide promptId={HEART_POSE} />}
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
