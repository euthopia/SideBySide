import type { CreateHeartResponse, HeartView } from "@shared/heart/protocol.ts";
import { ApiError, readJson, request } from "../api/http.ts";
import { accessFromLink, type HeartAccess, type SavedHeart, savedHearts } from "./access.ts";
import { type HeartPacket, newSecret, open, seal } from "./packet.ts";

export { type HeartAccess, heartLink, type SavedHeart, savedHearts } from "./access.ts";
export type { HeartPacket } from "./packet.ts";

/** Finish My Heart, for the screens. Photos are sealed on the way out and opened on the way in. */

export async function startHeart(packet: HeartPacket): Promise<SavedHeart> {
  const secret = await newSecret();
  const response = await request("/api/hearts", {
    method: "POST",
    body: await seal(packet, secret),
  });
  const { heartId, senderKey, claimKey, expiresAt } = await readJson<CreateHeartResponse>(response);
  const heart = { heartId, key: senderKey, secret, claimKey, expiresAt };
  savedHearts.save(heart);
  return heart;
}

const viewHeart = async (access: HeartAccess): Promise<HeartView> =>
  readJson(await request(path(access), { headers: as(access) }));

export interface LocatedHeart {
  readonly access: HeartAccess;
  readonly view: HeartView;
}

/**
 * Finds someone's way in: the place this device already has, or else the link they opened. Null
 * when neither leads anywhere.
 */
export async function locateHeart(heartId: string, hash: string): Promise<LocatedHeart | null> {
  for (const access of [savedHearts.find(heartId), accessFromLink(heartId, hash)]) {
    if (!access) continue;
    try {
      return { access, view: await viewHeart(access) };
    } catch (error) {
      if (!isTurnedAway(error)) throw error;
    }
  }
  return null;
}

/**
 * Becomes the one person who can finish it. The new key is kept before it is used, so if the answer
 * is lost on the way, asking again with the same key succeeds.
 */
export async function acceptHeart(invited: HeartAccess, expiresAt: number): Promise<HeartAccess> {
  const key = savedHearts.find(invited.heartId)?.key ?? (await newSecret());
  const accepted = { ...invited, key, expiresAt };
  savedHearts.save(accepted);
  try {
    await request(path(invited, "/claim"), {
      method: "POST",
      headers: { ...as(invited), "content-type": "application/json" },
      body: JSON.stringify({ recipientKey: key }),
    });
  } catch (error) {
    if (isTurnedAway(error)) savedHearts.forget(invited.heartId);
    throw error;
  }
  return accepted;
}

/** The server answered, and the answer was no. Asking again would change nothing. */
export const isTurnedAway = (error: unknown): boolean =>
  error instanceof ApiError && [401, 403, 404, 409].includes(error.status);

export async function readPacket(access: HeartAccess): Promise<HeartPacket> {
  const response = await request(path(access, "/packet"), { headers: as(access) });
  return open(await response.arrayBuffer(), access.secret);
}

export async function returnHeart(access: HeartAccess, packet: HeartPacket): Promise<void> {
  await request(path(access, "/packet"), {
    method: "PUT",
    headers: as(access),
    body: await seal(packet, access.secret),
  });
}

/** The sender has their copy, so the server's goes. */
export async function confirmSaved(access: HeartAccess): Promise<void> {
  await request(path(access, "/packet"), { method: "DELETE", headers: as(access) });
}

export async function endHeart(access: HeartAccess): Promise<void> {
  await request(path(access), { method: "DELETE", headers: as(access) });
  savedHearts.forget(access.heartId);
}

const as = ({ key }: HeartAccess) => ({ authorization: `Bearer ${key}` });
const path = ({ heartId }: HeartAccess, rest = ""): string =>
  `/api/hearts/${encodeURIComponent(heartId)}${rest}`;
