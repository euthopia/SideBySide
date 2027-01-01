import type {
  CreateRoomRequest,
  CreateRoomResponse,
  InviteDetails,
  InviteLookup,
  knockSchema,
  RoomCredentials,
  reportSchema,
} from "@shared/room/protocol.ts";
import type { InferInput } from "valibot";
import { asSeat, postJson, readJson, request, roomPath } from "./http.ts";

export type KnockRequest = InferInput<typeof knockSchema>;
export type Report = InferInput<typeof reportSchema>;

export const createRoom = (room: CreateRoomRequest): Promise<CreateRoomResponse> =>
  postJson("/api/rooms", room);

/** Issues a new link and code; the previous ones stop working. */
export async function replaceInvite(credentials: RoomCredentials): Promise<InviteDetails> {
  const response = await request(roomPath(credentials, "invite"), {
    method: "POST",
    headers: asSeat(credentials),
  });
  return readJson(response);
}

/** Accepts an invite key or a typed short code. */
export const lookupInvite = (invite: string): Promise<InviteLookup> =>
  postJson("/api/invites/lookup", { invite });

export const knock = (details: KnockRequest): Promise<RoomCredentials> =>
  postJson("/api/invites/knock", details);

export async function fileReport(report: Report): Promise<void> {
  await request("/api/reports", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(report),
  });
}
