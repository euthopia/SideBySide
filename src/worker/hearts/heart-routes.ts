import { claimHeartSchema, MAX_SEALED_BYTES } from "@shared/heart/protocol.ts";
import { unwrap } from "../http/answer.ts";
import { HttpError, json } from "../http/errors.ts";
import { bearerToken, readJson, readSealed } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { sealedResponse } from "../http/sealed-response.ts";
import { heartObject } from "../objects.ts";
import { randomToken } from "../secrets.ts";
import { assertSwitchedOn } from "../switches/switches.ts";

const HEART_ID = /^[\w-]{22}$/;
const done = (): Response => new Response(null, { status: 204 });

/** Checked before the heart is contacted, so made-up addresses never wake one. */
function heartAt({ params }: RouteContext) {
  const { heartId = "" } = params;
  if (!HEART_ID.test(heartId)) throw new HttpError(404, "unavailable");
  return heartObject(heartId);
}

async function create({ request }: RouteContext): Promise<Response> {
  await assertSwitchedOn("hearts");
  const packet = await readSealed(request, MAX_SEALED_BYTES);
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
  return sealedResponse(unwrap(await heartAt(context).read(bearerToken(context.request))));
}

async function reply(context: RouteContext): Promise<Response> {
  const heart = heartAt(context);
  const packet = await readSealed(context.request, MAX_SEALED_BYTES);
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
