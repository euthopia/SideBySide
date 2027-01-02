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
const organised = savedList<OrganisedParty>("side-by-side.parties", organisedSchema);
export const organisedParties = {
  save: organised.save,
  find: organised.find,
  forget: organised.forget,
  /** Ones that have not been erased yet, newest first. */
  current: (): readonly OrganisedParty[] =>
    organised.all().filter(({ erasedAt }) => erasedAt > Date.now()),
};
/** Parties somebody gave something to from this device. */
export const visitedParties = savedList<VisitedParty>("side-by-side.party-visits", visitedSchema);

/** Nothing is waited for between looking and saving, so two gifts at once come from one guest. */
export function rememberContribution(access: Access, contributionId: string): VisitedParty {
  const visit = visitedParties.find(access.id) ?? { contributorKey: newKey(), given: [] };
  const given = [...new Set([...visit.given, contributionId])];
  const remembered = { ...visit, ...access, given };
  visitedParties.save(remembered);
  return remembered;
}

export function forgetContribution(partyId: string, contributionId: string): void {
  const visit = visitedParties.find(partyId);
  if (!visit) return;
  visitedParties.save({ ...visit, given: visit.given.filter((id) => id !== contributionId) });
}
