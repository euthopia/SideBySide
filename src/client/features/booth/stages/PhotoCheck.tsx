import { Pause } from "lucide-react";
import type { ReactNode } from "react";
import { Button, ScreenTitle } from "../../../ui/index.ts";
import { BoothLayout } from "./BoothLayout.tsx";
import { ShotPosition } from "./Cue.tsx";
import { LargePhoto } from "./LargePhoto.tsx";
import styles from "./PhotoCheck.module.css";
import { ShotRow, type SlotPhoto } from "./ShotRow.tsx";

interface PhotoCheckProps {
  readonly photos: readonly SlotPhoto[];
  /** The photo just taken. */
  readonly slot: number;
  readonly retakesLeft: number;
  /** Why retaking isn't possible right now. */
  readonly retakeBlocked?: string | null;
  /** Given while the next photo will start by itself. */
  readonly onPause?: (() => void) | undefined;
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
  retakesLeft,
  retakeBlocked = null,
  onPause,
  tools,
  offline = false,
  onRetake,
  onKeep,
  onLeave,
}: PhotoCheckProps) {
  const standing = onPause ? "The next one starts by itself." : "Take as long as you like.";
  return (
    <BoothLayout
      onLeave={onLeave}
      label={<ShotPosition slot={slot} of={photos.length} />}
      tools={tools}
      offline={offline}
      cue={
        <>
          <ScreenTitle title="How’s this one?" className={styles.title} />
          <p role="status">{retakeBlocked ?? standing}</p>
        </>
      }
      picture={<LargePhoto photo={photos[slot] ?? "empty"} alt={`Photo ${slot + 1}, just taken`} />}
      controls={
        <>
          <ShotRow photos={photos} current={slot} />
          {onPause && <div key={slot} className={styles.running} aria-hidden />}
          <div className={styles.choice}>
            <Button
              variant="secondary"
              disabled={retakesLeft === 0 || retakeBlocked !== null}
              onClick={onRetake}
            >
              Retake
            </Button>
            <Button onClick={onKeep}>Keep this one</Button>
          </div>
          {onPause && (
            <Button
              variant="quiet"
              icon={<Pause size={20} strokeWidth={1.5} aria-hidden />}
              onClick={onPause}
            >
              Pause to look longer
            </Button>
          )}
        </>
      }
    />
  );
}
