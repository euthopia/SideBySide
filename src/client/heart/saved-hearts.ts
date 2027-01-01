import * as v from "valibot";
import { savedList } from "../sealed/access.ts";

const savedHeartSchema = v.object({
  id: v.string(),
  key: v.string(),
  secret: v.string(),
  expiresAt: v.number(),
  /** Kept by the person who started it until they have the picture, so they can send the link again. */
  claimKey: v.exactOptional(v.string()),
});
export type SavedHeart = v.InferOutput<typeof savedHeartSchema>;

const list = savedList<SavedHeart>("side-by-side.hearts", savedHeartSchema);
const isCurrent = ({ expiresAt }: SavedHeart) => expiresAt > Date.now();

/** Hearts this device has a part in. */
export const savedHearts = {
  save: list.save,
  forget: list.forget,
  find: (id: string): SavedHeart | null =>
    list.all().find((h) => h.id === id && isCurrent(h)) ?? null,
  /** Ones this person started and has not collected yet, newest first. */
  waiting: (): readonly SavedHeart[] => list.all().filter((h) => isCurrent(h) && h.claimKey),
  /** Nothing is left to come back for. The place is kept, so an old link can still explain itself. */
  settle(id: string): void {
    const heart = savedHearts.find(id);
    if (!heart) return;
    const { claimKey: _, ...settled } = heart;
    list.save(settled);
  },
};
