import { type PhotoShape, SHAPE_ASPECT, SOLO_SHOTS } from "@shared/booth/vocabulary.ts";
import { Pause, RectangleHorizontal, RectangleVertical, Users } from "lucide-react";
import { PoseOutline } from "../../art/index.ts";
import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import { Button, ScreenTitle } from "../../ui/index.ts";
import type { BoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import type { BoothPreferences } from "../booth/hooks/useBoothPreferences.ts";
import { usePoseCoach } from "../booth/hooks/usePoseCoach.ts";
import { useShotCount } from "../booth/hooks/useShotCount.ts";
import { useShotFeedback } from "../booth/hooks/useShotFeedback.ts";
import { AddPhotos } from "../booth/stages/AddPhotos.tsx";
import { BoothLayout } from "../booth/stages/BoothLayout.tsx";
import { BoothTools } from "../booth/stages/BoothTools.tsx";
import { ChoiceRow } from "../booth/stages/ChoiceRow.tsx";
import { CoachTip } from "../booth/stages/CoachTip.tsx";
import { Cue, ShotPosition } from "../booth/stages/Cue.tsx";
import { Dock, Tool } from "../booth/stages/Dock.tsx";
import { MoodField } from "../booth/stages/MoodField.tsx";
import { PaceField } from "../booth/stages/PaceField.tsx";
import { AnotherPose, Timer, TouchUpTool } from "../booth/stages/PoseHelp.tsx";
import { PrivacyNote } from "../booth/stages/PrivacyNote.tsx";
import { ShotRow } from "../booth/stages/ShotRow.tsx";
import { SlideShutter } from "../booth/stages/SlideShutter.tsx";
import { SwitchRow } from "../booth/stages/SwitchRow.tsx";
import {
  CameraFeed,
  GridLines,
  HalfMessage,
  ShutterFlash,
  WholeView,
} from "../booth/stages/Viewfinder.tsx";
import styles from "./SoloShoot.module.css";
import {
  askedOf,
  isGuided,
  sideOf,
  slotsLeft,
  soloCurrentSlot,
  soloSlotPhotos,
} from "./solo-view.ts";
import type { OwnPhotos } from "./useOwnPhotos.ts";

interface SoloShootProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly booth: BoothEquipment;
  readonly ownPhotos: OwnPhotos;
  readonly onLeave: () => void;
  /** The outlines stand as tall as the picture, or as wide as it for the photos they were drawn on. */
  readonly fitsOutline?: OutlineFit;
}

export type OutlineFit = "height" | "width";

/** The clock the solo session schedules its shutter on. */
const now = () => performance.now();

/** Lining up and the exposures, with one camera filling the frame. */
export function SoloShoot({
  snapshot,
  session,
  booth,
  ownPhotos,
  onLeave,
  fitsOutline = "height",
}: SoloShootProps) {
  const { camera, preferences } = booth;
  const { shot } = snapshot;
  const slot = soloCurrentSlot(snapshot);
  const shotCount = useShotCount(shot?.fireAt ?? null, snapshot.countdown, now);
  const count = shot ? shotCount : null;
  const promptId = snapshot.prompts[slot] ?? "";
  const isTaken = count?.kind === "taken";
  useShotFeedback(count, booth.feedback);
  const openCamera = camera.state.status === "ready" ? camera.state.camera : null;

  const hasGuide = isGuided(snapshot);

  const coaching = usePoseCoach({
    active: preferences.coach && hasGuide && (!count || count.kind === "pose"),
    camera: camera.state,
    promptId,
    place: "whole",
    aspect: SHAPE_ASPECT[snapshot.shape],
  });

  return (
    <BoothLayout
      onLeave={onLeave}
      shape={snapshot.shape}
      label={<ShotPosition slot={slot} of={snapshot.photos.length} side={sideOf(snapshot, slot)} />}
      tools={!shot && <SoloTools snapshot={snapshot} session={session} booth={booth} />}
      cue={
        <>
          <ScreenTitle title={shot ? "Taking photos" : "Line up"} className="visually-hidden" />
          <Cue
            slot={slot}
            of={snapshot.photos.length}
            {...askedOf(snapshot, slot)}
            count={count}
            voice={booth.preferences.voice}
          />
        </>
      }
      picture={
        <WholeView guide={preferences.guide && !shot && snapshot.group}>
          {openCamera ? (
            <CameraFeed
              stream={openCamera.stream}
              mirrored={openCamera.mirrored}
              label="Your camera"
            />
          ) : (
            <HalfMessage>Your camera is starting</HalfMessage>
          )}
          {preferences.grid && <GridLines />}
          {!isTaken && hasGuide && (
            <Outline
              promptId={promptId}
              fits={fitsOutline}
              shape={snapshot.shape}
              isDim={count?.kind === "count"}
              preferences={preferences}
            />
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
          <>
            <SoloDock snapshot={snapshot} session={session} booth={booth} />
            <StartSolo
              snapshot={snapshot}
              session={session}
              booth={booth}
              ownPhotos={ownPhotos}
              canStart={openCamera !== null}
            />
          </>
        )
      }
    />
  );
}

type SoloControlsProps = Pick<SoloShootProps, "snapshot" | "session" | "booth">;

/** What most people leave alone. Dares come without an outline, and out of no mood. */
function SoloTools({ snapshot, session, booth }: SoloControlsProps) {
  const { preferences, changePreferences } = booth;
  return (
    <BoothTools booth={booth} onSwitchCamera={booth.camera.switchFacing}>
      {!snapshot.dares && (
        <SwitchRow
          label="Flip the outline"
          hint="For using the other hand."
          checked={preferences.flipGuide}
          onChange={(flipGuide) => changePreferences({ flipGuide })}
        />
      )}
      {isGuided(snapshot) && booth.offers.coach && (
        <SwitchRow
          label="Coach me"
          hint="Your camera tells you how to move. Nothing leaves this phone."
          checked={preferences.coach}
          onChange={(coach) => changePreferences({ coach })}
        />
      )}
      {!snapshot.dares && (
        <MoodField
          mood={snapshot.mood}
          extra={{ "four-sides": "Four sides of me" }}
          onChange={session.setMood}
        />
      )}
      {!hasPhotos(snapshot) && (
        <ChoiceRow
          legend="Photos on the strip"
          options={SOLO_SHOTS.map((shots) => ({ value: shots, label: shots }))}
          value={snapshot.photos.length === 6 ? 6 : 4}
          onChange={session.setShots}
        />
      )}
    </BoothTools>
  );
}

function SoloDock({ snapshot, session, booth }: SoloControlsProps) {
  return (
    <Dock>
      <AnotherPose
        kind={snapshot.dares ? "Dare" : "Pose"}
        onSkip={() => session.skipPrompt(soloCurrentSlot(snapshot))}
      />
      <TouchUpTool booth={booth} />
      {!snapshot.dares && (
        <Tool
          icon={<Users size={20} strokeWidth={1.5} aria-hidden />}
          label="Group"
          name="Group, more than one of us"
          on={snapshot.group}
          onClick={() => session.setGroup(!snapshot.group)}
        />
      )}
      {!hasPhotos(snapshot) && <ShapeTool shape={snapshot.shape} onChange={session.setShape} />}
      <Timer seconds={snapshot.countdown} onChange={session.setCountdown} />
    </Dock>
  );
}

const hasPhotos = ({ photos }: SoloSnapshot): boolean => photos.some((photo) => photo !== null);

interface ShapeToolProps {
  readonly shape: PhotoShape;
  readonly onChange: (shape: PhotoShape) => void;
}

/** Turns the photos, and with them the strip. */
function ShapeTool({ shape, onChange }: ShapeToolProps) {
  const isPortrait = shape === "portrait";
  const Icon = isPortrait ? RectangleVertical : RectangleHorizontal;
  return (
    <Tool
      icon={<Icon size={20} strokeWidth={1.5} aria-hidden />}
      label={isPortrait ? "Portrait" : "Landscape"}
      name={isPortrait ? "Portrait photos" : "Landscape photos"}
      onClick={() => onChange(isPortrait ? "landscape" : "portrait")}
    />
  );
}

interface OutlineProps {
  readonly promptId: string;
  readonly fits: OutlineFit;
  readonly shape: PhotoShape;
  /** It steps back for the numbers, when people look at the lens. */
  readonly isDim: boolean;
  readonly preferences: BoothPreferences;
}

/** The pose to step into. Nothing but this screen ever sees it, so it is never in a photo. */
function Outline({ promptId, fits, shape, isDim, preferences }: OutlineProps) {
  // The coach marks the same place.
  if (!preferences.guide || preferences.coach) return null;
  const className = [
    styles.outline,
    shape === "landscape" && fits === "width" && styles.wide,
    preferences.flipGuide && styles.flipped,
    isDim && styles.dim,
  ];
  return <PoseOutline promptId={promptId} className={className.filter(Boolean).join(" ")} />;
}

interface StartSoloProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly booth: BoothEquipment;
  readonly ownPhotos: OwnPhotos;
  readonly canStart: boolean;
}

function StartSolo({ snapshot, session, booth, ownPhotos, canStart }: StartSoloProps) {
  const { pace } = booth.preferences;
  const problem = snapshot.captureFailed
    ? "The camera missed that one. Carry on when you’re ready."
    : ownPhotos.notice;
  return (
    <>
      <PaceField pace={pace} onChange={(next) => booth.changePreferences({ pace: next })} />
      <div className={styles.shutter}>
        <AddPhotos
          label="Add my own photos"
          look="icon"
          busy={ownPhotos.busy}
          several={slotsLeft(snapshot) > 1}
          onAdd={ownPhotos.add}
        />
        <SlideShutter disabled={!canStart || ownPhotos.busy} onShoot={() => session.start(pace)}>
          {pace === "auto" ? "Slide to start" : "Slide to shoot"}
        </SlideShutter>
      </div>
      {problem ? (
        <p role="status" className={styles.missed}>
          {problem}
        </p>
      ) : (
        <PrivacyNote mode="solo" />
      )}
    </>
  );
}
