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

/** What each of them is up to, for days when nobody feels like posing. */
export const DAILY_MOMENTS = [
  "your-morning",
  "eating-now",
  "my-favourite-colour",
  "from-your-window",
  "when-i-call",
  "todays-shoes",
  "reminded-you-of-me",
  "your-weather",
  "favourite-photo-again",
  "in-your-cup",
  "where-you-work",
  "one-good-thing",
  "how-tired",
  "something-green",
  "cosiest-corner",
  "last-laugh",
  "oldest-thing",
  "small-win",
  "what-you-hear",
  "wish-we-shared",
  "your-street",
  "busy-hands",
  "todays-outfit",
  "say-goodnight",
] as const;

const FIRST_DAY: Day = "2027-01-01";
/** From here on a moment and a pose take turns. Days before it keep the pose they were taken with. */
const MOMENTS_FROM: Day = "2027-01-05";

/** What a date asks for. The same for everyone, and never different when looking back. */
export function poseOf(day: Day): string {
  const since = daysBetween(MOMENTS_FROM, day);
  if (since < 0) return inTurn(DAILY_POSES, daysBetween(FIRST_DAY, day));
  return since % 2 === 0 ? inTurn(DAILY_MOMENTS, since / 2) : inTurn(DAILY_POSES, (since - 1) / 2);
}

function inTurn(ids: readonly [string, ...string[]], turn: number): string {
  const count = ids.length;
  return ids[((turn % count) + count) % count] ?? ids[0];
}
