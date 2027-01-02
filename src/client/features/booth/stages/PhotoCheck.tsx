import type { PhotoShape } from "@shared/booth/vocabulary.ts";
import { Pause } from "lucide-react";
import type { ReactNode } from "react";
import { Button, ScreenTitle } from "../../../ui/index.ts";
import { BoothLayout } from "./BoothLayout.tsx";
import { ShotPosition } from "./Cue.tsx";
import { FlickPhoto } from "./FlickPhoto.tsx";
import { LargePhoto, type OwnHalf } from "./LargePhoto.tsx";
import styles from "./PhotoCheck.module.css";
import { ShotRow, type SlotPhoto } from "./ShotRow.tsx";

interface PhotoCheckProps {
  readonly photos: readonly SlotPhoto[];
  /** The photo just taken. */
  readonly slot: number;
  /** Left out where there is no end to them. */
  readonly retakesLeft?: number;
  readonly shape?: PhotoShape;
  /** Why retaking isn't possible right now. */
  readonly retakeBlocked?: string | null;
  /** This person’s own half, for while the other one is on its way. */
  readonly ownHalf?: OwnHalf | undefined;
  /** Given while the next photo will start by itself, and how long it waits. */
  readonly running?: { readonly ms: number; readonly pause: () => void } | undefined;
  readonly tools?: ReactNode;
  readonly offline?: boolean;
  readonly onRetake: () => void;
  readonly onKeep: () => void;
  readonly onLeave: () => void;
}

/** A good look at the photo just taken, before the next one. */
export function PhotoCheck({
  photos,
  slot,
  retakesLeft = Number.POSITIVE_INFINITY,
  shape,
  retakeBlocked = null,
  ownHalf,
  running,
  tools,
  offline = false,
  onRetake,
  onKeep,
  onLeave,
}: PhotoCheckProps) {
  const canRetake = retakesLeft > 0 && retakeBlocked === null;
  const ways = running
    ? "Flick left to retake, or wait for the next one."
    : "Flick left to retake, right to keep.";
  const standing = canRetake ? ways : "No tries left for this one.";
  return (
    <BoothLayout
      onLeave={onLeave}
      label={<ShotPosition slot={slot} of={photos.length} />}
      tools={tools}
      offline={offline}
      shape={shape}
      cue={
        <>
          <ScreenTitle title="How’s this one?" className={styles.title} />
          <p role="status">{retakeBlocked ?? standing}</p>
        </>
      }
      picture={
        <FlickPhoto
          onRetake={canRetake && !offline ? onRetake : null}
          onKeep={offline ? null : onKeep}
        >
          <LargePhoto
            photo={photos[slot] ?? "empty"}
            alt={`Photo ${slot + 1}, just taken`}
            ownHalf={ownHalf}
          />
        </FlickPhoto>
      }
      controls={
        <>
          <ShotRow photos={photos} current={slot} />
          {running && (
            <div
              key={slot}
              className={styles.running}
              style={{ animationDuration: `${running.ms}ms` }}
              aria-hidden
            />
          )}
          <div className={styles.choice}>
            <Button variant="secondary" disabled={!canRetake} onClick={onRetake}>
              Retake
            </Button>
            <Button onClick={onKeep}>Keep this one</Button>
          </div>
          {running && (
            <Button
              variant="quiet"
              icon={<Pause size={20} strokeWidth={1.5} aria-hidden />}
              onClick={running.pause}
            >
              Pause to look longer
            </Button>
          )}
        </>
      }
    />
  );
}
