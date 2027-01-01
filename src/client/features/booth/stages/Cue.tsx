import { promptText } from "@shared/booth/prompts.ts";
import { SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../ui/index.ts";
import type { ShotCount } from "../hooks/useShotCount.ts";
import { useSpokenCue } from "../hooks/useSpokenCue.ts";
import styles from "./Cue.module.css";

interface CueProps {
  readonly slot: number;
  /** How many photos there are in all. */
  readonly of?: number;
  readonly promptId: string | undefined;
  /** Null while lining up. */
  readonly count: ShotCount | null;
  readonly voice: boolean;
  readonly onSkipPrompt?: (() => void) | undefined;
  /** More ways to get ready, next to the choice of pose. */
  readonly children?: ReactNode;
}

/** The pose, then the count, in one place. It sits by the lens so nobody looks away to read it. */
export function Cue({
  slot,
  of = SHOTS_PER_STRIP,
  promptId,
  count,
  voice,
  onSkipPrompt,
  children,
}: CueProps) {
  const pose = promptId === undefined ? "" : promptText(promptId);
  const line = count && spoken(count, { slot, of, pose });
  useSpokenCue(voice, line);
  return (
    <div className={styles.cue}>
      {count?.kind === "count" ? (
        <span key={count.seconds} className={styles.numeral} aria-hidden>
          {count.seconds}
        </span>
      ) : (
        <>
          <p className={styles.pose}>{count?.kind === "taken" ? "Got it" : pose}</p>
          {!count && (
            <div className={styles.help}>
              {onSkipPrompt && (
                <Button
                  variant="quiet"
                  icon={<RefreshCw size={16} strokeWidth={1.5} aria-hidden />}
                  onClick={onSkipPrompt}
                >
                  Another pose
                </Button>
              )}
              {children}
            </div>
          )}
        </>
      )}
      {count && (
        <p className="visually-hidden" aria-live="assertive">
          {line}
        </p>
      )}
    </div>
  );
}

export function ShotPosition({ slot }: { readonly slot: number }) {
  return (
    <p className={styles.position}>
      {slot + 1} of {SHOTS_PER_STRIP}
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
