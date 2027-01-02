import * as v from "valibot";
import { type Access, newKey, savedList } from "../sealed/index.ts";

const access = { id: v.string(), key: v.string(), secret: v.string() };

const organisedSchema = v.object({
  ...access,
  /** So a list of them needs no connection. */
  title: v.string(),
  erasedAt: v.number(),
});
export type OrganisedParty = v.InferOutput<typeof organisedSchema>;

const visitedSchema = v.object({
  ...access,
  /** Proves to the server that a strip came from this phone. */
  contributorKey: v.string(),
  /** The ids of what this phone gave and has not taken back. */
  given: v.array(v.string()),
});
export type VisitedParty = v.InferOutput<typeof visitedSchema>;

/** Parties this device organises. Losing these and the link loses the party. */
export const organisedParties = savedList<OrganisedParty>("side-by-side.parties", organisedSchema);
/** Parties somebody gave something to from this device. */
export const visitedParties = savedList<VisitedParty>("side-by-side.party-visits", visitedSchema);

/** Nothing is waited for between looking and saving, so two gifts at once come from one guest. */
export function rememberGift(access: Access, giftId: string): VisitedParty {
  const visit = visitedParties.find(access.id) ?? { contributorKey: newKey(), given: [] };
  const given = [...new Set([...visit.given, giftId])];
  const remembered = { ...visit, ...access, given };
  visitedParties.save(remembered);
  return remembered;
}

export function forgetGift(partyId: string, giftId: string): void {
  const visit = visitedParties.find(partyId);
  if (!visit) return;
  visitedParties.save({ ...visit, given: visit.given.filter((id) => id !== giftId) });
}
