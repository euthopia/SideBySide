import type { Mood } from "./vocabulary.ts";

/** Poses that only work when the two halves meet at the seam. Each has a guide drawing. */
export const SEAM_POSES = [
  "heart",
  "pinky-promise",
  "shoulder-lean",
  "cheers",
  "pass-object",
  "pull-rope",
  "high-five",
] as const;
export type SeamPose = (typeof SEAM_POSES)[number];

/** "solo" is one person, "group" several people on one phone, "remote" two people across the seam. */
export type PromptAudience = "solo" | "group" | "remote";

/** "surprise" is not a mood a prompt can have: it draws from all the others. */
export type PromptMood = Exclude<Mood, "surprise">;

export interface Prompt {
  /** Stored in room state, so an id never changes meaning once shipped. */
  readonly id: string;
  readonly mood: PromptMood;
  readonly audience: PromptAudience;
  readonly text: string;
  readonly seamPose?: SeamPose;
}

export const PROMPTS: readonly Prompt[] = [
  { id: "chin-on-palm", mood: "sweet", audience: "solo", text: "Rest your chin on your palm" },
  { id: "blow-a-kiss", mood: "sweet", audience: "solo", text: "Blow a kiss to the camera" },
  { id: "tiny-wave", mood: "sweet", audience: "solo", text: "Give the lens a tiny wave" },
  { id: "eyes-closed", mood: "sweet", audience: "solo", text: "Smile with your eyes closed" },
  { id: "finger-heart", mood: "sweet", audience: "solo", text: "Make a little finger heart" },
  { id: "heads-together", mood: "sweet", audience: "group", text: "Lean your heads together" },
  { id: "frame-faces", mood: "sweet", audience: "group", text: "Frame each other's faces" },
  { id: "heart-above", mood: "sweet", audience: "group", text: "Make a heart above you" },
  { id: "look-and-grin", mood: "sweet", audience: "group", text: "Look at each other and grin" },
  { id: "point-to-each-other", mood: "sweet", audience: "group", text: "Point to each other" },
  {
    id: "half-a-heart",
    mood: "sweet",
    audience: "remote",
    text: "Make half a heart each",
    seamPose: "heart",
  },
  { id: "kiss-across", mood: "sweet", audience: "remote", text: "Send a kiss across the line" },
  {
    id: "meet-pinkies",
    mood: "sweet",
    audience: "remote",
    text: "Meet pinkies at the dot",
    seamPose: "pinky-promise",
  },
  {
    id: "lean-to-shoulder",
    mood: "sweet",
    audience: "remote",
    text: "Lean towards their shoulder",
    seamPose: "shoulder-lean",
  },
  {
    id: "cups-together",
    mood: "sweet",
    audience: "remote",
    text: "Bring your cups together",
    seamPose: "cheers",
  },

  { id: "funniest-face", mood: "chaotic", audience: "solo", text: "Pull your funniest face" },
  { id: "hair-fly", mood: "chaotic", audience: "solo", text: "Make your hair fly" },
  { id: "saw-a-ghost", mood: "chaotic", audience: "solo", text: "Pretend you saw a ghost" },
  { id: "puffed-cheeks", mood: "chaotic", audience: "solo", text: "Make your cheeks puff up" },
  { id: "pretend-sneeze", mood: "chaotic", audience: "solo", text: "Pretend to sneeze" },
  { id: "swap-expressions", mood: "chaotic", audience: "group", text: "Swap expressions" },
  { id: "gasp-and-shrug", mood: "chaotic", audience: "group", text: "One gasps, one shrugs" },
  { id: "freeze-mid-laugh", mood: "chaotic", audience: "group", text: "Freeze mid-laugh" },
  { id: "copy-the-tallest", mood: "chaotic", audience: "group", text: "Copy the tallest person" },
  { id: "rock-band", mood: "chaotic", audience: "group", text: "Pose like a rock band" },
  {
    id: "pass-a-present",
    mood: "chaotic",
    audience: "remote",
    text: "Pass an imaginary present",
    seamPose: "pass-object",
  },
  {
    id: "invisible-rope",
    mood: "chaotic",
    audience: "remote",
    text: "Pull the invisible rope",
    seamPose: "pull-rope",
  },
  {
    id: "high-five-the-line",
    mood: "chaotic",
    audience: "remote",
    text: "High five on the line",
    seamPose: "high-five",
  },
  {
    id: "mirror-funniest-face",
    mood: "chaotic",
    audience: "remote",
    text: "Mirror their funniest face",
  },
  { id: "windy-seam", mood: "chaotic", audience: "remote", text: "Pretend the seam is windy" },

  { id: "past-the-lens", mood: "cool", audience: "solo", text: "Look past the lens" },
  { id: "chin-tilt", mood: "cool", audience: "solo", text: "Tilt your chin slightly" },
  { id: "tiny-salute", mood: "cool", audience: "solo", text: "Give a tiny salute" },
  { id: "over-one-shoulder", mood: "cool", audience: "solo", text: "Look over one shoulder" },
  { id: "straight-face", mood: "cool", audience: "solo", text: "Hold a straight face" },
  { id: "back-to-back", mood: "cool", audience: "group", text: "Stand back to back" },
  { id: "magazine-pose", mood: "cool", audience: "group", text: "Strike a magazine pose" },
  { id: "face-opposite-ways", mood: "cool", audience: "group", text: "Face opposite ways" },
  { id: "movie-poster", mood: "cool", audience: "group", text: "Pose like a movie poster" },
  { id: "matching-peace", mood: "cool", audience: "group", text: "Make matching peace signs" },
  { id: "opposite-edges", mood: "cool", audience: "remote", text: "Look out to opposite edges" },
  { id: "match-eye-level", mood: "cool", audience: "remote", text: "Match your eye level" },
  { id: "same-dot", mood: "cool", audience: "remote", text: "Point at the same dot" },
  { id: "fold-arms-in-sync", mood: "cool", audience: "remote", text: "Fold your arms in sync" },
  { id: "slow-head-tilt", mood: "cool", audience: "remote", text: "Mirror a slow head tilt" },

  {
    id: "home-movie-wave",
    mood: "nostalgic",
    audience: "solo",
    text: "Wave like an old home movie",
  },
  { id: "imaginary-phone", mood: "nostalgic", audience: "solo", text: "Hold an imaginary phone" },
  { id: "childhood-grin", mood: "nostalgic", audience: "solo", text: "Do your childhood grin" },
  { id: "take-a-photo", mood: "nostalgic", audience: "solo", text: "Pretend to take a photo" },
  { id: "finger-frame", mood: "nostalgic", audience: "solo", text: "Frame the lens with fingers" },
  { id: "school-photo", mood: "nostalgic", audience: "group", text: "Recreate a school photo" },
  {
    id: "class-portrait",
    mood: "nostalgic",
    audience: "group",
    text: "Pose like a class portrait",
  },
  { id: "bunny-ears", mood: "nostalgic", audience: "group", text: "Make bunny ears together" },
  { id: "old-photo", mood: "nostalgic", audience: "group", text: "Copy a favourite old photo" },
  { id: "goodbye-wave", mood: "nostalgic", audience: "group", text: "Give a big goodbye wave" },
  { id: "opposite-waves", mood: "nostalgic", audience: "remote", text: "Wave from opposite sides" },
  { id: "answer-a-call", mood: "nostalgic", audience: "remote", text: "Answer an imaginary call" },
  {
    id: "star-in-the-middle",
    mood: "nostalgic",
    audience: "remote",
    text: "Draw a star in the middle",
  },
  { id: "pass-a-print", mood: "nostalgic", audience: "remote", text: "Pass an imaginary print" },
  { id: "window-together", mood: "nostalgic", audience: "remote", text: "Make a window together" },
];
