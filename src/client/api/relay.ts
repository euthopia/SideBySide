import type { RoomCredentials } from "@shared/room/protocol.ts";
import { ApiError, asSeat, PHOTO_TIMEOUT_MS, readJson, request, roomPath } from "./http.ts";

/** Endpoints only the live session uses: temporary still storage and connection servers. */

const stillPath = (credentials: RoomCredentials, takeId: string): string =>
  roomPath(credentials, `stills/${encodeURIComponent(takeId)}`);

export async function uploadStill(
  credentials: RoomCredentials,
  takeId: string,
  photo: Blob,
  signal: AbortSignal,
): Promise<void> {
  await request(
    stillPath(credentials, takeId),
    {
      method: "PUT",
      headers: { ...asSeat(credentials), "content-type": "image/jpeg" },
      body: photo,
      signal,
    },
    PHOTO_TIMEOUT_MS,
  );
}

/** The partner's half, or null while they have not uploaded it. */
export async function downloadStill(
  credentials: RoomCredentials,
  takeId: string,
  signal: AbortSignal,
): Promise<Blob | null> {
  try {
    const response = await request(
      stillPath(credentials, takeId),
      { headers: asSeat(credentials), signal },
      PHOTO_TIMEOUT_MS,
    );
    return await response.blob();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function fetchIceServers(credentials: RoomCredentials): Promise<RTCIceServer[]> {
  const response = await request(roomPath(credentials, "ice"), { headers: asSeat(credentials) });
  const { iceServers } = await readJson<{ iceServers: RTCIceServer[] }>(response);
  return iceServers;
}
