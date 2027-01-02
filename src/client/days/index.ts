import type { Day } from "@shared/days/calendar.ts";
import {
  type CreateDuoResponse,
  type DayEntry,
  type DuoSeat,
  type DuoView,
  MAX_SEALED_HALF_BYTES,
} from "@shared/days/protocol.ts";
import { PHOTO_TIMEOUT_MS, readJson, request } from "../api/http.ts";
import {
  type Access,
  accessFromLink,
  asHolder,
  isTurnedAway,
  locate,
  newSecret,
  openPacket,
  openText,
  sealPacket,
  sealText,
} from "../sealed/index.ts";
import { jpegWithin } from "../strip/index.ts";
import { rememberDuo, type SavedDuo, savedDuos } from "./saved-duos.ts";
import { openVisit, sealVisit, type Visit } from "./visit.ts";

export { type Month, monthBefore, monthOf, weeksOf } from "./month.ts";
export { dailyReminder } from "./reminder.ts";
export { rememberDuo, savedDuos } from "./saved-duos.ts";
export { DAYS_PER_STRIP, type StripProgress, stripProgress } from "./strips.ts";
export { daysUntil, type Visit } from "./visit.ts";

/** Day by Day, for the screens. Names and photos are sealed on the way out and opened on the way in. */

export interface Duo {
  readonly access: Access;
  readonly role: DuoView["role"];
  /** The other person. Null until someone takes the seat, or for someone invited, the host. */
  readonly partnerName: string | null;
  readonly days: readonly DayEntry[];
  readonly finished: number;
  readonly visit: Visit | null;
}

export interface DayPhotos {
  readonly left: Blob;
  readonly right: Blob;
  /** What the other person said about sharing. */
  readonly partnerAgrees: boolean;
}

export async function startDuo(name: string): Promise<SavedDuo> {
  const secret = await newSecret();
  const response = await sendJson("/api/duos", { name: await sealText(name, secret) });
  const { duoId, seatKey, claimKey } = await readJson<CreateDuoResponse>(response);
  const duo = { id: duoId, key: seatKey, secret, claimKey, stripsSeen: 0, mayShare: false };
  savedDuos.save(duo);
  return duo;
}

export async function findDuo(id: string, hash: string): Promise<Duo | null> {
  const located = await locate([savedDuos.find(id), accessFromLink(id, hash)], async (access) =>
    readJson<DuoView>(await request(path(access), { headers: asHolder(access) })),
  );
  if (!located) return null;
  const { access, view } = located;
  const { role, names, days, finished, visit } = view;
  const sealedName = role === "right" || role === "invited" ? names.left : names.right;
  const partnerName = sealedName && (await openText(sealedName, access.secret));
  if (role !== "invited") keep(access, partnerName);
  return {
    access,
    role,
    partnerName,
    days,
    finished,
    visit: await openVisit(visit, access.secret),
  };
}

/** Opening someone's own link on a new phone brings their place with it. */
function keep({ id, key, secret }: Access, partnerName: string | null): void {
  const saved = savedDuos.find(id) ?? { stripsSeen: 0, mayShare: false };
  const { claimKey, ...rest } = { claimKey: undefined, ...saved };
  savedDuos.save({
    ...rest,
    id,
    key,
    secret,
    ...(partnerName ? { partnerName } : claimKey && { claimKey }),
  });
}

/** As with a heart, the new key is kept before it is used, so a lost answer is no loss. */
export async function joinDuo(invited: Access, name: string): Promise<void> {
  const key = savedDuos.find(invited.id)?.key ?? (await newSecret());
  savedDuos.save({ ...invited, key, stripsSeen: 0, mayShare: false });
  try {
    const sealedName = await sealText(name, invited.secret);
    await sendJson(path(invited, "/claim"), { name: sealedName, seatKey: key }, invited);
  } catch (error) {
    if (isTurnedAway(error)) savedDuos.forget(invited.id);
    throw error;
  }
}

export async function addHalf(
  access: Access,
  day: Day,
  photo: Blob,
  mayShare: boolean,
): Promise<void> {
  await request(
    path(access, `/days/${day}`),
    {
      method: "PUT",
      headers: asHolder(access),
      body: await sealPacket(
        { photos: [await jpegWithin(photo, MAX_SEALED_HALF_BYTES - 2_000)], mayShare },
        access.secret,
      ),
    },
    PHOTO_TIMEOUT_MS,
  );
  rememberDuo(access.id, { mayShare });
}

/** Sets when they meet next, for both of them. Null clears it. */
export async function planVisit(access: Access, visit: Visit | null): Promise<void> {
  await request(path(access, "/visit"), {
    method: "PUT",
    headers: { "content-type": "application/json", ...asHolder(access) },
    body: JSON.stringify({ visit: visit && (await sealVisit(visit, access.secret)) }),
  });
}

export async function readHalf(access: Access, day: Day, seat: DuoSeat) {
  const response = await request(
    path(access, `/days/${day}/${seat}`),
    {
      headers: asHolder(access),
    },
    PHOTO_TIMEOUT_MS,
  );
  const { photos, mayShare } = await openPacket(await response.arrayBuffer(), access.secret);
  const [photo] = photos;
  if (!photo) throw new Error("The half holds no photo");
  return { photo, mayShare };
}

const finishedDays = new Map<string, Promise<DayPhotos>>();

/** Both halves of a finished day. They never change, so each is fetched once while the page is open. */
export function readDay(access: Access, day: Day, seat: DuoSeat): Promise<DayPhotos> {
  const name = `${access.id}/${day}`;
  const known = finishedDays.get(name);
  if (known) return known;
  const reading = Promise.all([readHalf(access, day, "left"), readHalf(access, day, "right")]).then(
    ([left, right]) => ({
      left: left.photo,
      right: right.photo,
      partnerAgrees: (seat === "left" ? right : left).mayShare,
    }),
  );
  finishedDays.set(name, reading);
  reading.catch(() => finishedDays.delete(name));
  return reading;
}

export async function endDuo(access: Access): Promise<void> {
  await request(path(access), { method: "DELETE", headers: asHolder(access) });
  savedDuos.forget(access.id);
}

const sendJson = (url: string, body: unknown, access?: Access): Promise<Response> =>
  request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(access && asHolder(access)) },
    body: JSON.stringify(body),
  });

const path = ({ id }: Access, rest = ""): string => `/api/duos/${encodeURIComponent(id)}${rest}`;
