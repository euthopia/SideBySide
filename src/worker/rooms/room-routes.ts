import { createRoomSchema, MAX_STILL_BYTES, roomStepSchema } from "@shared/room/protocol.ts";
import { unwrap } from "../http/answer.ts";
import { HttpError, json } from "../http/errors.ts";
import { bearerToken, readBody, readJson } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { iceServers } from "../ice.ts";
import { isRoomId, newRoomId } from "../invites/invite-key.ts";
import { roomObject } from "../objects.ts";
import { looksLikeJpeg } from "./stills.ts";

/** Checked before the room is contacted, so made-up addresses never wake one. */
function roomAt({ params }: RouteContext) {
  const { roomId = "" } = params;
  if (!isRoomId(roomId)) throw new HttpError(404, "unavailable");
  return roomObject(roomId);
}

async function createRoom({ request }: RouteContext): Promise<Response> {
  const input = await readJson(request, createRoomSchema);
  const roomId = newRoomId();
  return json(await roomObject(roomId).create(roomId, input), 201);
}

async function rotateInvite(context: RouteContext): Promise<Response> {
  return json(unwrap(await roomAt(context).rotateInvite(bearerToken(context.request))));
}

async function openSocket(context: RouteContext): Promise<Response> {
  if (context.request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
    throw new HttpError(426, "upgrade-required");
  }
  return roomAt(context).fetch(context.request);
}

async function getIceServers(context: RouteContext): Promise<Response> {
  unwrap(await roomAt(context).authorize(bearerToken(context.request)));
  return json({ iceServers: await iceServers(context.env) });
}

async function countStep(context: RouteContext): Promise<Response> {
  const room = roomAt(context);
  const { step } = await readJson(context.request, roomStepSchema);
  unwrap(await room.countStep(bearerToken(context.request), step));
  return new Response(null, { status: 202 });
}

async function putStill(context: RouteContext): Promise<Response> {
  const { request, params } = context;
  const room = roomAt(context);
  if (request.headers.get("content-type") !== "image/jpeg") throw new HttpError(415, "not-a-jpeg");
  const jpeg = await readBody(request, MAX_STILL_BYTES);
  if (!looksLikeJpeg(jpeg)) throw new HttpError(415, "not-a-jpeg");
  unwrap(await room.putStill(bearerToken(request), params.takeId ?? "", jpeg));
  return new Response(null, { status: 204 });
}

async function getStill(context: RouteContext): Promise<Response> {
  const { request, params } = context;
  const jpeg = unwrap(
    await roomAt(context).getPartnerStill(bearerToken(request), params.takeId ?? ""),
  );
  return new Response(jpeg, {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

export const roomRoutes: readonly Route[] = [
  route("POST", "/api/rooms", createRoom, "CREATE_LIMITER"),
  route("POST", "/api/rooms/:roomId/invite", rotateInvite, "CREATE_LIMITER"),
  route("GET", "/api/rooms/:roomId/socket", openSocket),
  route("GET", "/api/rooms/:roomId/ice", getIceServers, "EVENT_LIMITER"),
  route("POST", "/api/rooms/:roomId/steps", countStep, "EVENT_LIMITER"),
  route("PUT", "/api/rooms/:roomId/stills/:takeId", putStill),
  route("GET", "/api/rooms/:roomId/stills/:takeId", getStill),
];
