import { exports } from "cloudflare:workers";
import type {
  CreateRoomResponse,
  InviteDetails,
  InviteLookup,
  RoomCredentials,
} from "@shared/room/protocol.ts";

export const ORIGIN = "https://sidebyside.test";

/** Each call comes from a new address, so rate limits do not leak between tests. */
const someAddress = (): string => crypto.randomUUID();

export function request(path: string, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers);
  if (!headers.has("cf-connecting-ip")) headers.set("cf-connecting-ip", someAddress());
  return new Request(ORIGIN + path, { ...init, headers });
}

export const call = (path: string, init?: RequestInit): Promise<Response> =>
  exports.default.fetch(request(path, init));

export const post = (path: string, body: unknown, headers: HeadersInit = {}): Promise<Response> =>
  call(path, { method: "POST", body: JSON.stringify(body), headers });

export const bearer = (key: string) => ({ authorization: `Bearer ${key}` });

export async function createRoom(): Promise<CreateRoomResponse> {
  const response = await post("/api/rooms", { hostName: "Mina", card: "classic" });
  return response.json();
}

export async function lookup(invite: string): Promise<InviteLookup> {
  const response = await post("/api/invites/lookup", { invite });
  return response.json();
}

export const knock = (inviteKey: string, name = "Theo"): Promise<Response> =>
  post("/api/invites/knock", { inviteKey, name });

export async function knockForKey(inviteKey: string): Promise<RoomCredentials> {
  const response = await knock(inviteKey);
  return response.json();
}

export async function rotateInvite({ roomId, seatKey }: RoomCredentials): Promise<InviteDetails> {
  const response = await call(`/api/rooms/${roomId}/invite`, {
    method: "POST",
    headers: bearer(seatKey),
  });
  return response.json();
}

const JPEG_START = [0xff, 0xd8, 0xff, 0xe0];
export const jpegOf = (...bytes: number[]): Uint8Array<ArrayBuffer> =>
  new Uint8Array([...JPEG_START, ...bytes]);

export const putStill = (
  { roomId, seatKey }: RoomCredentials,
  takeId: string,
  body: Uint8Array<ArrayBuffer>,
  contentType = "image/jpeg",
): Promise<Response> =>
  call(`/api/rooms/${roomId}/stills/${takeId}`, {
    method: "PUT",
    body,
    headers: { ...bearer(seatKey), "content-type": contentType },
  });

export const getStill = ({ roomId, seatKey }: RoomCredentials, takeId: string): Promise<Response> =>
  call(`/api/rooms/${roomId}/stills/${takeId}`, { headers: bearer(seatKey) });
