import { promptText } from "@shared/booth/prompts.ts";
import { SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import type { ShotCount } from "../hooks/useShotCount.ts";
import { useSpokenCue } from "../hooks/useSpokenCue.ts";
import styles from "./Cue.module.css";

interface CueProps {
  readonly slot: number;
  /** How many photos there are in all. */
  readonly of?: number;
  readonly promptId?: string | undefined;
  /** What to do, where there is no prompt for it. */
  readonly words?: string;
  /** Null while lining up. */
  readonly count: ShotCount | null;
  readonly voice: boolean;
}

/** The pose, then the count, in one place. It sits by the lens so nobody looks away to read it. */
export function Cue({ slot, of = SHOTS_PER_STRIP, promptId, words = "", count, voice }: CueProps) {
  const pose = promptId === undefined ? words : promptText(promptId);
  const line = count && spoken(count, { slot, of, pose });
  useSpokenCue(voice, line);
  return (
    <div className={styles.cue}>
      {count?.kind === "count" ? (
        <span key={count.seconds} className={styles.numeral} aria-hidden>
          {count.seconds}
        </span>
      ) : (
        <p key={pose} className={styles.pose}>
          {count?.kind === "taken" ? "Got it" : pose}
        </p>
      )}
      {count?.kind === "pose" && (
        <p key={`get ready ${slot}`} className={styles.prepare}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="10" pathLength="1" />
          </svg>
          Find your pose
        </p>
      )}
      {count && (
        <p className="visually-hidden" aria-live="assertive">
          {line}
        </p>
      )}
    </div>
  );
}

interface ShotPositionProps {
  readonly slot: number;
  readonly of?: number;
  /** Which side of somebody this photo is of. */
  readonly side?: string | null;
}

export function ShotPosition({ slot, of = SHOTS_PER_STRIP, side }: ShotPositionProps) {
  return (
    <p className={styles.position}>
      {slot + 1} of {of}
      {side && `, ${side.toLowerCase()}`}
    </p>
  );
}

function spoken(
  count: ShotCount,
  { slot, of, pose }: { slot: number; of: number; pose: string },
): string {
  switch (count.kind) {
    case "pose":
      return of === 1 ? pose : `Photo ${slot + 1} of ${of}. ${pose}`;
    case "count":
      return String(count.seconds);
    case "taken":
      return "Photo taken";
  }
}
