import {
  type CreateHeartResponse,
  type HeartView,
  MAX_SEALED_BYTES,
} from "@shared/heart/protocol.ts";
import { PHOTO_TIMEOUT_MS, readJson, request } from "../api/http.ts";
import {
  type Access,
  accessFromLink,
  asHolder,
  isTurnedAway,
  locate,
  newSecret,
  openPacket,
  type PhotoPacket,
  sealPacket,
} from "../sealed/index.ts";
import { jpegWithin } from "../strip/index.ts";
import { type SavedHeart, savedHearts } from "./saved-hearts.ts";

export { type SavedHeart, savedHearts } from "./saved-hearts.ts";

/** Finish My Heart, for the screens. Photos are sealed on the way out and opened on the way in. */

export interface LocatedHeart {
  readonly access: Access;
  readonly view: HeartView;
}

export async function startHeart(packet: PhotoPacket): Promise<SavedHeart> {
  const secret = await newSecret();
  const response = await request(
    "/api/hearts",
    {
      method: "POST",
      body: await sealPacket(await fitting(packet), secret),
    },
    PHOTO_TIMEOUT_MS,
  );
  const { heartId, senderKey, claimKey, expiresAt } = await readJson<CreateHeartResponse>(response);
  const heart = { id: heartId, key: senderKey, secret, claimKey, expiresAt };
  savedHearts.save(heart);
  return heart;
}

export const locateHeart = (id: string, hash: string): Promise<LocatedHeart | null> =>
  locate([savedHearts.find(id), accessFromLink(id, hash)], async (access) =>
    readJson<HeartView>(await request(path(access), { headers: asHolder(access) })),
  );

/**
 * Becomes the one person who can finish it. The new key is kept before it is used, so if the answer
 * is lost on the way, asking again with the same key succeeds.
 */
export async function acceptHeart(invited: Access, expiresAt: number): Promise<void> {
  const key = savedHearts.find(invited.id)?.key ?? (await newSecret());
  savedHearts.save({ ...invited, key, expiresAt });
  try {
    await request(path(invited, "/claim"), {
      method: "POST",
      headers: { ...asHolder(invited), "content-type": "application/json" },
      body: JSON.stringify({ recipientKey: key }),
    });
  } catch (error) {
    if (isTurnedAway(error)) savedHearts.forget(invited.id);
    throw error;
  }
}

export async function readPacket(access: Access): Promise<PhotoPacket> {
  const response = await request(
    path(access, "/packet"),
    { headers: asHolder(access) },
    PHOTO_TIMEOUT_MS,
  );
  return openPacket(await response.arrayBuffer(), access.secret);
}

export async function returnHeart(access: Access, packet: PhotoPacket): Promise<void> {
  await request(
    path(access, "/packet"),
    {
      method: "PUT",
      headers: asHolder(access),
      body: await sealPacket(await fitting(packet), access.secret),
    },
    PHOTO_TIMEOUT_MS,
  );
}

/** The sender has their copy, so the server's goes. */
export async function confirmSaved(access: Access): Promise<void> {
  await request(path(access, "/packet"), { method: "DELETE", headers: asHolder(access) });
}

export async function endHeart(access: Access): Promise<void> {
  await request(path(access), { method: "DELETE", headers: asHolder(access) });
  savedHearts.forget(access.id);
}

const path = ({ id }: Access, rest = ""): string => `/api/hearts/${encodeURIComponent(id)}${rest}`;

/** What is left for the photos once they have been sealed with a few facts. */
const MAX_PHOTO_BYTES = MAX_SEALED_BYTES - 2_000;

/** Two sharp halves can be more than the server holds for one heart, so each gets its share of it. */
async function fitting({ photos, mayShare }: PhotoPacket): Promise<PhotoPacket> {
  const share = Math.floor(MAX_PHOTO_BYTES / photos.length);
  return { mayShare, photos: await Promise.all(photos.map((photo) => jpegWithin(photo, share))) };
}
