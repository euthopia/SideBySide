import {
  CONTRIBUTOR_HEADER,
  type ContributionEntry,
  type CreatePartyResponse,
  MAX_SEALED_CONTRIBUTION_BYTES,
  PARTY_KEPT_MS,
  type PartyTimes,
  type PartyView,
} from "@shared/party/protocol.ts";
import * as v from "valibot";
import { ApiError, postJson, readJson, request } from "../api/http.ts";
import {
  type Access,
  accessFromLink,
  asHolder,
  isTurnedAway,
  linkTo,
  locate,
  newId,
  newLetterbox,
  newSecret,
  openLetter,
  openText,
  pack,
  sealLetter,
  sealText,
  unpack,
} from "../sealed/index.ts";
import { jpegWithin } from "../strip/index.ts";
import {
  forgetContribution,
  organisedParties,
  rememberContribution,
  visitedParties,
} from "./saved-parties.ts";

export { type Album, createAlbum } from "./album.ts";
export { type OrganisedParty, organisedParties } from "./saved-parties.ts";

/** Parties, for the screens. Everything is locked on the way out and opened on the way in. */

interface PartyFacts extends PartyTimes {
  readonly access: Access;
  readonly title: string;
  /** What guests call the person it is for. */
  readonly organiser: string;
}

export interface GuestParty extends PartyFacts {
  readonly role: "guest";
  /** Where the organiser's letterbox is. */
  readonly address: string;
}

export interface OrganisersParty extends PartyFacts {
  readonly role: "organiser";
  readonly contributions: readonly ContributionEntry[];
  readonly contributors: number;
  readonly keyring: Keyring;
}

export interface Contribution {
  readonly strip: Blob;
  /** Empty when it wasn't signed. */
  readonly from: string;
  readonly wish: string;
}

export interface PartyPlan {
  readonly title: string;
  readonly organiser: string;
  /** When the day of the party is over, where it happens. */
  readonly endsAt: number;
}

/** What guests may read, and where they post. */
const detailsSchema = v.object({ title: v.string(), organiser: v.string(), address: v.string() });
/** Everything the organiser needs on another phone. */
const keyringSchema = v.object({
  guestKey: v.string(),
  guestSecret: v.string(),
  letterboxKey: v.string(),
});
type Keyring = v.InferOutput<typeof keyringSchema>;
const wordsSchema = v.object({ from: v.string(), wish: v.string() });

/** A strip is heavy, and a room full of phones shares one connection. */
const STRIP_TIMEOUT_MS = 60_000;
/** What is left for the strip itself once there are words and a seal around it. */
const MAX_STRIP_BYTES = MAX_SEALED_CONTRIBUTION_BYTES - 4_000;

export async function startParty({ title, organiser, endsAt }: PartyPlan): Promise<Access> {
  const [organiserKey, organiserSecret, guestKey, guestSecret, letterbox] = await Promise.all([
    newSecret(),
    newSecret(),
    newSecret(),
    newSecret(),
    newLetterbox(),
  ]);
  const keyring: Keyring = { guestKey, guestSecret, letterboxKey: letterbox.key };
  const { partyId } = await postJson<CreatePartyResponse>("/api/parties", {
    organiserKey,
    guestKey,
    details: await sealText(
      JSON.stringify({ title, organiser, address: letterbox.address }),
      guestSecret,
    ),
    keyring: await sealText(JSON.stringify(keyring), organiserSecret),
    endsAt,
  });
  const access = { id: partyId, key: organiserKey, secret: organiserSecret };
  organisedParties.save({ ...access, title, erasedAt: endsAt + PARTY_KEPT_MS });
  return access;
}

/**
 * A link decides who somebody is, so an organiser can open the guests' one to see what they see.
 * Without one, it is whatever this phone was last.
 */
export async function findParty(
  id: string,
  hash: string,
): Promise<OrganisersParty | GuestParty | null> {
  const located = await locate(
    [accessFromLink(id, hash), organisedParties.find(id), visitedParties.find(id)],
    async (access) =>
      readJson<PartyView>(await request(path(access), { headers: asHolder(access) })),
  );
  if (!located) {
    // Ended from another device, perhaps. Nothing here leads to it any more.
    organisedParties.forget(id);
    return null;
  }
  const { view } = located;
  const access = { id, key: located.access.key, secret: located.access.secret };
  const { isOpen, closesAt, erasedAt } = view;
  const times = { isOpen, closesAt, erasedAt };
  if (view.role === "guest") {
    const details = await openJson(view.details, access.secret, detailsSchema);
    return { role: "guest", access, ...details, ...times };
  }
  const keyring = await openJson(view.keyring, access.secret, keyringSchema);
  const { title, organiser } = await openJson(view.details, keyring.guestSecret, detailsSchema);
  organisedParties.save({ ...access, title, erasedAt });
  const { contributions, contributors } = view;
  return {
    role: "organiser",
    access,
    title,
    organiser,
    ...times,
    keyring,
    contributions,
    contributors,
  };
}

/** Lets anyone give, and nobody look. */
export const guestLink = ({ access, keyring }: OrganisersParty): string =>
  linkTo("party", { id: access.id, key: keyring.guestKey, secret: keyring.guestSecret });

/** Opens everything. For the organiser alone. */
export const organiserLink = ({ access }: OrganisersParty): string => linkTo("party", access);

export async function give(
  party: GuestParty,
  { strip, from, wish }: Contribution,
  /** The same one when trying again, so a lost answer never gives a strip twice. */
  id = newId(),
): Promise<void> {
  const { access, address } = party;
  // Kept before asking, or a lost answer would leave a strip nobody could take back.
  const { contributorKey } = rememberContribution(access, id);
  try {
    await request(
      path(access, `/contributions/${id}`),
      {
        method: "PUT",
        headers: { ...asHolder(access), [CONTRIBUTOR_HEADER]: contributorKey },
        body: await sealLetter(
          await pack({ from, wish }, [await jpegWithin(strip, MAX_STRIP_BYTES)]),
          address,
        ),
      },
      STRIP_TIMEOUT_MS,
    );
  } catch (error) {
    if (isTurnedAway(error)) forgetContribution(access.id, id);
    throw error;
  }
}

export const givenTo = (partyId: string): readonly string[] =>
  visitedParties.find(partyId)?.given ?? [];

export async function takeBack({ access }: GuestParty, id: string): Promise<void> {
  const visit = visitedParties.find(access.id);
  if (!visit) throw new Error("This phone gave nothing to this party");
  try {
    await request(path(access, `/contributions/${id}`), {
      method: "DELETE",
      headers: { ...asHolder(access), [CONTRIBUTOR_HEADER]: visit.contributorKey },
    });
  } catch (error) {
    // When the whole party is gone, so is the strip.
    if (!isGone(error)) throw error;
  }
  forgetContribution(access.id, id);
}

export async function openContribution(
  { access, keyring }: OrganisersParty,
  id: string,
): Promise<Contribution> {
  const response = await request(
    path(access, `/contributions/${id}`),
    { headers: asHolder(access) },
    STRIP_TIMEOUT_MS,
  );
  const letter = await openLetter(await response.arrayBuffer(), keyring.letterboxKey);
  const { facts, photos } = unpack(letter, wordsSchema);
  const [strip] = photos;
  if (!strip) throw new Error("The contribution holds no strip");
  return { strip, ...facts };
}

export async function removeContribution({ access }: OrganisersParty, id: string): Promise<void> {
  await request(path(access, `/contributions/${id}`), {
    method: "DELETE",
    headers: asHolder(access),
  });
}

export async function setDoor({ access }: OrganisersParty, open: boolean): Promise<void> {
  await request(path(access, "/door"), {
    method: "PUT",
    headers: { "content-type": "application/json", ...asHolder(access) },
    body: JSON.stringify({ open }),
  });
}

export async function endParty({ access }: OrganisersParty): Promise<void> {
  await request(path(access), { method: "DELETE", headers: asHolder(access) });
  organisedParties.forget(access.id);
}

/** The party has ended, or what was asked for was taken back. */
export const isGone = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404;

const openJson = async <T>(
  sealed: string,
  secret: string,
  schema: v.GenericSchema<unknown, T>,
): Promise<T> => v.parse(schema, JSON.parse(await openText(sealed, secret)));

const path = ({ id }: Access, rest = ""): string => `/api/parties/${encodeURIComponent(id)}${rest}`;
