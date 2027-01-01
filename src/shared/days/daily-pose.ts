import { type Day, daysBetween } from "./calendar.ts";

/**
 * Four weeks of poses that work when neither person can see the other yet. Each pose that meets at
 * the line is a few days from the next, and everyone in the world gets the same one on a date.
 */
export const DAILY_POSES = [
  "half-a-heart",
  "childhood-grin",
  "past-the-lens",
  "high-five-the-line",
  "blow-a-kiss",
  "saw-a-ghost",
  "cups-together",
  "straight-face",
  "opposite-waves",
  "puffed-cheeks",
  "meet-pinkies",
  "tiny-salute",
  "answer-a-call",
  "eyes-closed",
  "invisible-rope",
  "funniest-face",
  "opposite-edges",
  "lean-to-shoulder",
  "finger-heart",
  "windy-seam",
  "imaginary-phone",
  "pass-a-present",
  "match-eye-level",
  "hair-fly",
  "kiss-across",
  "window-together",
  "same-dot",
  "pass-a-print",
] as const;

const FIRST_DAY: Day = "2027-01-01";

export function poseOf(day: Day): string {
  const count = DAILY_POSES.length;
  const index = ((daysBetween(FIRST_DAY, day) % count) + count) % count;
  return DAILY_POSES[index] ?? DAILY_POSES[0];
}
