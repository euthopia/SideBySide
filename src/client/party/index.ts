import { FRAME_IDS, type FrameId } from "@shared/booth/vocabulary.ts";
import { type Day, isDay } from "@shared/days/calendar.ts";
import {
  CONTRIBUTOR_HEADER,
  type ContributionEntry,
  type CreatePartyResponse,
  DOOR_STAYS_OPEN_MS,
  MAX_SEALED_CONTRIBUTION_BYTES,
  PARTY_KEPT_MS,
  type PartyTimes,
  type PartyView,
} from "@shared/party/protocol.ts";
import * as v from "valibot";
import { PHOTO_TIMEOUT_MS, postJson, readJson, request } from "../api/http.ts";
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
import { isGone } from "./gone.ts";
import {
  forgetContribution,
  organisedParties,
  rememberContribution,
  visitedParties,
} from "./saved-parties.ts";

export { type Album, createAlbum, type Glimpse, type Poster } from "./album.ts";
export { nextToOpen, type Showing, turnOver } from "./big-screen.ts";
export {
  hiddenFromScreen,
  hideFromScreen,
  type OrganisedParty,
  organisedParties,
} from "./saved-parties.ts";

/** Parties, for the screens. Everything is locked on the way out and opened on the way in. */

interface PartyFacts extends PartyTimes {
  readonly access: Access;
  readonly title: string;
  /** What guests call whoever it is for. */
  readonly organiser: string;
  /** The day it is held, as the organiser's calendar says. Null for parties from before it was kept. */
  readonly day: Day | null;
  /** What its strips are printed on, until a guest chooses otherwise. Null leaves it to them. */
  readonly paper: FrameId | null;
}

export interface GuestParty extends PartyFacts {
  readonly role: "guest";
  /** Where the organiser's letterbox is. */
  readonly address: string;
}

export interface OrganisersParty extends PartyFacts {
  readonly role: "organiser";
  /** Some time on the day of the party. */
  readonly heldOn: number;
  readonly contributions: readonly ContributionEntry[];
  readonly contributors: number;
  readonly keyring: Keyring;
}

export interface Contribution {
  readonly strip: Blob;
  /** Empty when it wasn't signed. */
  readonly from: string;
  readonly wish: string;
  /** Whether its guest said everybody at the party may see it. */
  readonly forEveryone: boolean;
}

export interface PartyPlan {
  readonly title: string;
  readonly organiser: string;
  readonly day: Day;
  readonly paper: FrameId;
  /** When that day is over, where it happens. */
  readonly endsAt: number;
}

/** What guests may read, and where they post. */
const detailsSchema = v.object({
  title: v.string(),
  organiser: v.string(),
  address: v.string(),
  day: v.optional(v.nullable(v.pipe(v.string(), v.check(isDay))), null),
  // A paper that is not in this version of the app is no reason to keep somebody out.
  paper: v.optional(v.fallback(v.nullable(v.picklist(FRAME_IDS)), null), null),
});
/** Everything the organiser needs on another phone. */
const keyringSchema = v.object({
  guestKey: v.string(),
  guestSecret: v.string(),
  letterboxKey: v.string(),
});
type Keyring = v.InferOutput<typeof keyringSchema>;
const wordsSchema = v.object({
  from: v.string(),
  wish: v.string(),
  /** Nobody was asked before there was a big screen, and nobody said yes. */
  forEveryone: v.optional(v.boolean(), false),
});

/** What is left for the strip itself once there are words and a seal around it. */
const MAX_STRIP_BYTES = MAX_SEALED_CONTRIBUTION_BYTES - 4_000;

export async function startParty({ endsAt, ...plan }: PartyPlan): Promise<Access> {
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
    details: await sealText(JSON.stringify({ ...plan, address: letterbox.address }), guestSecret),
    keyring: await sealText(JSON.stringify(keyring), organiserSecret),
    endsAt,
  });
  const access = { id: partyId, key: organiserKey, secret: organiserSecret };
  organisedParties.save({ ...access, title: plan.title, erasedAt: endsAt + PARTY_KEPT_MS });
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
  const { title, organiser, day, paper } = await openJson(
    view.details,
    keyring.guestSecret,
    detailsSchema,
  );
  organisedParties.save({ ...access, title, erasedAt });
  const { contributions, contributors } = view;
  return {
    role: "organiser",
    access,
    title,
    organiser,
    day,
    paper,
    ...times,
    heldOn: closesAt - DOOR_STAYS_OPEN_MS - 1,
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
  { strip, ...words }: Contribution,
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
          await pack(words, [await jpegWithin(strip, MAX_STRIP_BYTES)]),
          address,
        ),
      },
      PHOTO_TIMEOUT_MS,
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
    PHOTO_TIMEOUT_MS,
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

const openJson = async <T>(
  sealed: string,
  secret: string,
  schema: v.GenericSchema<unknown, T>,
): Promise<T> => v.parse(schema, JSON.parse(await openText(sealed, secret)));

const path = ({ id }: Access, rest = ""): string => `/api/parties/${encodeURIComponent(id)}${rest}`;
