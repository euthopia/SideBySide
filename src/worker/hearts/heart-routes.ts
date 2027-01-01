import { claimHeartSchema, MAX_SEALED_BYTES } from "@shared/heart/protocol.ts";
import { unwrap } from "../http/answer.ts";
import { HttpError, json } from "../http/errors.ts";
import { bearerToken, readBody, readJson } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { heartObject } from "../objects.ts";
import { randomToken } from "../secrets.ts";

const HEART_ID = /^[\w-]{22}$/;
const done = (): Response => new Response(null, { status: 204 });

/** Checked before the heart is contacted, so made-up addresses never wake one. */
function heartAt({ params }: RouteContext) {
  const { heartId = "" } = params;
  if (!HEART_ID.test(heartId)) throw new HttpError(404, "unavailable");
  return heartObject(heartId);
}

async function sealedPacket(request: Request): Promise<Uint8Array> {
  const packet = await readBody(request, MAX_SEALED_BYTES);
  if (packet.byteLength === 0) throw new HttpError(400, "invalid-request");
  return packet;
}

async function create({ request }: RouteContext): Promise<Response> {
  const packet = await sealedPacket(request);
  const heartId = randomToken(128);
  return json(await heartObject(heartId).create(heartId, packet), 201);
}

async function view(context: RouteContext): Promise<Response> {
  return json(unwrap(await heartAt(context).view(bearerToken(context.request))));
}

async function claim(context: RouteContext): Promise<Response> {
  const heart = heartAt(context);
  const { recipientKey } = await readJson(context.request, claimHeartSchema);
  unwrap(await heart.claim(bearerToken(context.request), recipientKey));
  return done();
}

async function read(context: RouteContext): Promise<Response> {
  const packet = unwrap(await heartAt(context).read(bearerToken(context.request)));
  return new Response(packet, {
    headers: {
      "content-type": "application/octet-stream",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

async function reply(context: RouteContext): Promise<Response> {
  const heart = heartAt(context);
  const packet = await sealedPacket(context.request);
  unwrap(await heart.reply(bearerToken(context.request), packet));
  return done();
}

async function confirmSaved(context: RouteContext): Promise<Response> {
  unwrap(await heartAt(context).confirmSaved(bearerToken(context.request)));
  return done();
}

async function end(context: RouteContext): Promise<Response> {
  unwrap(await heartAt(context).end(bearerToken(context.request)));
  return done();
}

export const heartRoutes: readonly Route[] = [
  route("POST", "/api/hearts", create, "CREATE_LIMITER"),
  route("GET", "/api/hearts/:heartId", view, "EVENT_LIMITER"),
  route("DELETE", "/api/hearts/:heartId", end, "EVENT_LIMITER"),
  route("POST", "/api/hearts/:heartId/claim", claim, "INVITE_LIMITER"),
  route("GET", "/api/hearts/:heartId/packet", read, "EVENT_LIMITER"),
  route("PUT", "/api/hearts/:heartId/packet", reply, "EVENT_LIMITER"),
  route("DELETE", "/api/hearts/:heartId/packet", confirmSaved, "EVENT_LIMITER"),
];
