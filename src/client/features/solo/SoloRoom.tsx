import { type ReactNode, useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { track } from "../../api/index.ts";
import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import { useObservable } from "../../booth/observable.ts";
import { chosenStyle, soloPath } from "../../style/index.ts";
import { useBackButton } from "../../ui/index.ts";
import { type BoothEquipment, useBoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import type { OpenCamera } from "../booth/hooks/useCamera.ts";
import { useConfirmLeaving } from "../booth/hooks/useConfirmLeaving.ts";
import { useMilestone } from "../booth/hooks/useMilestone.ts";
import { useOwnPhotos } from "../booth/hooks/useOwnPhotos.ts";
import { useSessionCamera } from "../booth/hooks/useSessionCamera.ts";
import {
  type CoverChoice,
  type StripPrints,
  useStripPrints,
} from "../booth/hooks/useStripPrints.ts";
import { AddPhotosInstead } from "../booth/stages/AddPhotos.tsx";
import { CameraHelp } from "../booth/stages/CameraHelp.tsx";
import { LeaveDialog } from "../booth/stages/LeaveDialog.tsx";
import { firstTitle } from "./CoverChoices.tsx";
import { SoloCheck } from "./SoloCheck.tsx";
import { SoloDecorate } from "./SoloDecorate.tsx";
import { SoloKeep } from "./SoloKeep.tsx";
import { SoloReview } from "./SoloReview.tsx";
import { SoloShoot } from "./SoloShoot.tsx";
import { coverWords, type PrintedCaption, slotsLeft, soloStripContent } from "./solo-view.ts";

/** Why somebody is in this booth, when it is not just for themselves. */
export interface Occasion {
  /** What brings them back here in another browser. */
  readonly continueAt: string;
  readonly onLeave: () => void;
  /** Goes on every strip, in place of a city and today’s date. */
  readonly caption: PrintedCaption;
  /**
   * Comes after they have been offered their own copy. The id stays the same however often the strip is
   * edited, until a photo in it changes, and the strip is null until it is drawn.
   */
  readonly afterwards: (pictureId: string, strip: Blob | null) => ReactNode;
}

/** One person runs the whole booth. Photos stay in this page's memory. */
interface SoloRoomProps {
  readonly session: SoloSession;
  /** Given for the sample booth: its own camera, and nothing that happens there is counted. */
  readonly sampleCamera?: OpenCamera;
  readonly occasion?: Occasion;
}

export function SoloRoom({ session, sampleCamera, occasion }: SoloRoomProps) {
  const isSample = sampleCamera !== undefined;
  const snapshot = useObservable(session);
  const { phase, mood, group } = snapshot;
  const shots = snapshot.photos.length;
  const stripIsShown = phase === "decorating" || phase === "finished";

  const booth = useBoothEquipment({
    cameraWanted: !stripIsShown,
    openCamera: sampleCamera,
  });
  const camera = booth.camera.state;
  useSessionCamera(session, camera);
  const [chosen, setChosen] = useState<Partial<CoverChoice>>({});
  const cover = useMemo<CoverChoice>(
    () => ({
      title: firstTitle({ mood, group }),
      front: 0,
      ...chosen,
      words: coverWords(mood, shots),
    }),
    [chosen, mood, group, shots],
  );
  const prints = useStripPrints(
    stripIsShown ? soloStripContent(snapshot, occasion?.caption) : null,
    {
      cover,
      isDraft: phase === "decorating",
    },
  );

  useEffect(() => {
    // Nobody is posing for a page they have left.
    const pause = () => document.hidden && session.pause();
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, [session]);

  // What somebody chose for one strip is where the next one starts, with or without a partner.
  const isOccasion = occasion !== undefined;
  const { film, frame } = snapshot.look;
  useEffect(() => {
    // A paper somebody else chose for their party says nothing about this person.
    if (stripIsShown && !isOccasion) chosenStyle.set({ film, frame });
  }, [stripIsShown, isOccasion, film, frame]);

  const [saved, setSaved] = useState<SoloSnapshot | null>(null);
  const isSaved = saved !== null && isSamePrint(saved, snapshot);
  const isLosable = !isSample && !isSaved && snapshot.photos.some((photo) => photo !== null);
  useMilestone(!isSample && camera.status === "ready", () =>
    track({ name: "solo_camera_ready", mode: "solo" }),
  );
  useMilestone(!isSample && camera.status === "failed", () =>
    track({ name: "camera_failed", mode: "solo" }),
  );
  useMilestone(!isSample && phase === "finished", () =>
    track({ name: "solo_finished", mode: "solo" }),
  );

  const [asking, setAsking] = useState<"leave" | "start over" | null>(null);
  const [, navigate] = useLocation();
  const leave = occasion?.onLeave ?? (() => navigate("/"));
  const askToLeave = () => setAsking("leave");
  useConfirmLeaving(isLosable, askToLeave);
  // There is a party behind this booth, and it has no address of its own to go back to.
  useBackButton(occasion !== undefined && !isLosable, leave);
  // The same way the arrow on that screen goes. Nothing is lost on the way.
  useBackButton(phase === "decorating", session.backToReview);

  return (
    <>
      <SoloStage
        snapshot={snapshot}
        session={session}
        booth={booth}
        prints={prints}
        cover={cover}
        onCover={(change) => setChosen((current) => ({ ...current, ...change }))}
        isSample={isSample}
        occasion={occasion}
        isSaved={isSaved}
        onSaved={() => setSaved(snapshot)}
        onMakeAnother={isLosable ? () => setAsking("start over") : session.startOver}
        onLeave={isLosable ? askToLeave : leave}
      />
      <LeaveDialog open={asking === "leave"} onStay={() => setAsking(null)} onLeave={leave}>
        Your photos are only on this page. Anything you haven’t saved will be lost.
      </LeaveDialog>
      <LeaveDialog
        open={asking === "start over"}
        title="Start another strip?"
        stay="Keep this one"
        leave="Start another"
        onStay={() => setAsking(null)}
        onLeave={() => {
          setAsking(null);
          session.startOver();
        }}
      >
        You haven’t saved this strip, and it’s only on this page.
      </LeaveDialog>
    </>
  );
}

/** As many as there is room for. */
async function putInStrip(
  session: SoloSession,
  files: readonly File[],
  slot?: number,
): Promise<string | null> {
  const most = slot === undefined ? slotsLeft(session.get()) : 1;
  await session.addPhotos(files.slice(0, most), slot);
  return files.length > most ? `There was room for ${most}, so we used the first ${most}.` : null;
}

/** Whether what was saved is still what is on show. */
const isSamePrint = (a: SoloSnapshot, b: SoloSnapshot): boolean =>
  a.photos === b.photos && a.look === b.look;

const newPictureId = () => `solo ${crypto.randomUUID()}`;

/** The same for as long as a finished strip has the same photos in it, whatever else is edited. */
function usePictureId({ phase, photos }: SoloSnapshot): string {
  const [picture, setPicture] = useState(() => ({ id: newPictureId(), photos }));
  if (phase === "finished" && picture.photos !== photos) {
    setPicture({ id: newPictureId(), photos });
  }
  return picture.id;
}

interface SoloStageProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly booth: BoothEquipment;
  readonly prints: StripPrints;
  readonly cover: CoverChoice;
  readonly onCover: (change: Partial<CoverChoice>) => void;
  readonly isSample: boolean;
  readonly occasion: Occasion | undefined;
  readonly isSaved: boolean;
  readonly onSaved: () => void;
  readonly onMakeAnother: () => void;
  readonly onLeave: () => void;
}

function SoloStage({
  snapshot,
  session,
  booth,
  prints,
  cover,
  onCover,
  isSample,
  occasion,
  isSaved,
  onSaved,
  onMakeAnother,
  onLeave,
}: SoloStageProps) {
  const ownPhotos = useOwnPhotos({
    putIn: (files, slot) => putInStrip(session, files, slot),
    held: () => session.get().photos,
  });
  const shared = { snapshot, session, booth, ownPhotos, onLeave };
  const camera = booth.camera.state;
  const pictureId = usePictureId(snapshot);

  // A retake in the middle of the strip is settled before the next photo.
  if (snapshot.challenger) return <SoloReview {...shared} />;
  if (snapshot.check) return <SoloCheck {...shared} check={snapshot.check} />;

  switch (snapshot.phase) {
    case "framing":
    case "shooting":
      return camera.status === "failed" ? (
        <CameraHelp
          fault={camera.fault}
          isStillSo={camera.isStillSo}
          onRetry={booth.camera.retry}
          continueAt={occasion?.continueAt ?? soloPath(snapshot.look)}
          onLeave={onLeave}
          instead={<AddPhotosInstead ownPhotos={ownPhotos} several={slotsLeft(snapshot) > 1} />}
        />
      ) : (
        <SoloShoot {...shared} fitsOutline={isSample ? "width" : "height"} />
      );
    case "review":
      return <SoloReview {...shared} />;
    case "decorating":
      return (
        <SoloDecorate
          snapshot={snapshot}
          session={session}
          strip={prints.strip}
          hasCaption={occasion !== undefined}
        />
      );
    case "finished":
      return (
        <SoloKeep
          {...shared}
          prints={prints}
          cover={cover}
          onCover={onCover}
          pictureId={isSample ? null : pictureId}
          isSaved={isSaved}
          onSaved={onSaved}
          onMakeAnother={onMakeAnother}
          afterwards={occasion?.afterwards(
            pictureId,
            prints.strip.status === "ready" ? prints.strip.blob : null,
          )}
        />
      );
  }
}
