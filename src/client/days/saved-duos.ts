import * as v from "valibot";
import { savedList } from "../sealed/access.ts";

const savedDuoSchema = v.object({
  id: v.string(),
  key: v.string(),
  secret: v.string(),
  /** Kept until someone takes the other seat, so the link can be sent again. */
  claimKey: v.exactOptional(v.string()),
  partnerName: v.exactOptional(v.string()),
  /** How many strips this person has already watched print. */
  stripsSeen: v.optional(v.number(), 0),
  /** The last day whose envelope this person opened. */
  openedDay: v.exactOptional(v.string()),
  /** Their last answer, so it is asked once and not every day. */
  mayShare: v.optional(v.boolean(), false),
});
export type SavedDuo = v.InferOutput<typeof savedDuoSchema>;

/** The people this device does Day by Day with. */
export const savedDuos = savedList<SavedDuo>("side-by-side.duos", savedDuoSchema);

/** Changes what is remembered about one of them, if this device still has it. */
export function rememberDuo(id: string, change: Partial<Omit<SavedDuo, "id">>): void {
  const duo = savedDuos.find(id);
  if (duo) savedDuos.save({ ...duo, ...change });
}
