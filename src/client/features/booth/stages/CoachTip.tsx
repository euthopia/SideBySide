import { Check } from "lucide-react";
import { HeadMark } from "../../../art/index.ts";
import type { Advice, Coaching } from "../../../coach/index.ts";
import type { PoseCoaching } from "../hooks/usePoseCoach.ts";
import styles from "./CoachTip.module.css";

const WORDS: Readonly<Record<Advice, string>> = {
  "step-in": "Bring your face into the picture",
  closer: "Come a little closer",
  further: "Move back a little",
  up: "Move up a little",
  down: "Move down a little",
  "to-middle": "Move towards the middle",
  "to-line": "Move closer to the line",
  "from-line": "Move away from the line",
  "show-hand": "Bring your hand into the picture",
  "hand-to-line": "Reach for the line",
  "hand-up": "Raise your hand a little",
  "hand-down": "Lower your hand a little",
  "in-place": "Hold it there",
};

/** Lies over this person's own camera: where to put their head, and one instruction at a time. */
export function CoachTip({ coaching, mark }: PoseCoaching) {
  const isInPlace = coaching.kind === "watching" && coaching.advice === "in-place";
  return (
    <>
      {coaching.kind !== "unavailable" && (
        <HeadMark {...mark.head} aspect={mark.aspect} isMet={isInPlace} className={styles.mark} />
      )}
      <p className={styles.tip} role="status">
        {isInPlace && <Check size={16} strokeWidth={2} aria-hidden />}
        {wordsFor(coaching)}
      </p>
    </>
  );
}

function wordsFor(coaching: Coaching): string {
  switch (coaching.kind) {
    case "loading":
      return "Getting the coach ready. About 8 MB, just once";
    case "watching":
      return WORDS[coaching.advice];
    case "unavailable":
      return "The coach can’t run here. Use the marks instead";
  }
}
