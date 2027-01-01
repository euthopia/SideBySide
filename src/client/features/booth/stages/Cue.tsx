import { promptText } from "@shared/booth/prompts.ts";
import { SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import { RefreshCw, ScanFace } from "lucide-react";
import { Button } from "../../../ui/index.ts";
import type { ShotCount } from "../hooks/useShotCount.ts";
import styles from "./Cue.module.css";

interface CueProps {
  readonly slot: number;
  readonly promptId: string | undefined;
  /** Null while lining up. */
  readonly count: ShotCount | null;
  readonly onSkipPrompt?: (() => void) | undefined;
  /** Left out once the coach is on, or where it cannot help. */
  readonly onCoach?: (() => void) | undefined;
}

/** The pose, then the count, in one place. It sits by the lens so nobody looks away to read it. */
export function Cue({ slot, promptId, count, onSkipPrompt, onCoach }: CueProps) {
  const pose = promptId === undefined ? "" : promptText(promptId);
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
              {onCoach && (
                <Button
                  variant="quiet"
                  icon={<ScanFace size={16} strokeWidth={1.5} aria-hidden />}
                  onClick={onCoach}
                >
                  Coach my pose
                </Button>
              )}
            </div>
          )}
        </>
      )}
      {count && (
        <p className="visually-hidden" aria-live="assertive">
          {spoken(count, slot, pose)}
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

function spoken(count: ShotCount, slot: number, pose: string): string {
  switch (count.kind) {
    case "pose":
      return `Photo ${slot + 1} of ${SHOTS_PER_STRIP}. ${pose}`;
    case "count":
      return String(count.seconds);
    case "taken":
      return "Photo taken";
  }
}
