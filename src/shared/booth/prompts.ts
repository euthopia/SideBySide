import { PROMPTS, type Prompt, type PromptAudience, type SeamPose } from "./prompts.data.ts";
import type { Mood } from "./vocabulary.ts";

export {
  PROMPTS,
  type Prompt,
  type PromptAudience,
  type PromptMood,
  SEAM_POSES,
  type SeamPose,
} from "./prompts.data.ts";

/** Shown if an older client meets a prompt it does not know. */
const UNKNOWN_PROMPT = "Strike your own pose";

const promptsById = new Map(PROMPTS.map((prompt) => [prompt.id, prompt]));

export const promptText = (id: string): string => promptsById.get(id)?.text ?? UNKNOWN_PROMPT;

export const seamPoseOf = (id: string): SeamPose | null => promptsById.get(id)?.seamPose ?? null;

export interface PromptChoice {
  readonly audience: PromptAudience;
  readonly mood: Mood;
  readonly count: number;
  /** Ids to avoid, such as those already on the strip or skipped. */
  readonly exclude?: readonly string[];
  /** 0 <= n < 1. */
  readonly random: () => number;
}

/**
 * Picks prompt ids for a strip, never repeating one within the result. A mood is small, so when its
 * unused prompts run out the choice widens to other moods before it goes back to excluded prompts.
 */
export function choosePrompts(options: PromptChoice): string[] {
  const { audience, mood, count, exclude = [], random } = options;
  const suitsAudience = PROMPTS.filter((prompt) => suits(prompt, audience));
  const inMood = (prompt: Prompt) => mood === "surprise" || prompt.mood === mood;
  const isFresh = (prompt: Prompt) => !exclude.includes(prompt.id);

  const ranked = [
    suitsAudience.filter((prompt) => isFresh(prompt) && inMood(prompt)),
    suitsAudience.filter((prompt) => isFresh(prompt) && !inMood(prompt)),
    suitsAudience.filter((prompt) => !isFresh(prompt)),
  ].flatMap((tier) => shuffled(tier, random));
  const chosen = ranked.slice(0, count);

  // A whole strip across the seam should have one pose that meets on it. Replacing a single skipped
  // prompt should not, or skipping would only ever offer seam poses.
  const isWholeStrip = count > 1;
  if (audience === "remote" && isWholeStrip && !chosen.some((prompt) => prompt.seamPose)) {
    const seamPrompt = ranked.find((p) => p.seamPose && isFresh(p) && inMood(p));
    if (seamPrompt) chosen[Math.floor(random() * chosen.length)] = seamPrompt;
  }
  return chosen.map((prompt) => prompt.id);
}

const suits = (prompt: Prompt, audience: PromptAudience): boolean =>
  prompt.audience === audience || (audience === "group" && prompt.audience === "solo");

/** Sorting by one random key per item keeps the shuffle unbiased. */
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  return items
    .map((item) => ({ item, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);
}
