import { isDay } from "@shared/days/calendar.ts";
import {
  claimDuoSchema,
  createDuoSchema,
  type DuoSeat,
  MAX_SEALED_HALF_BYTES,
  visitSchema,
} from "@shared/days/protocol.ts";
import { unwrap } from "../http/answer.ts";
import { HttpError, json } from "../http/errors.ts";
import { bearerToken, readJson, readSealed } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { sealedResponse } from "../http/sealed-response.ts";
import { duoObject } from "../objects.ts";
import { randomToken } from "../secrets.ts";
import { assertSwitchedOn } from "../switches/switches.ts";

const DUO_ID = /^[\w-]{22}$/;
const done = (): Response => new Response(null, { status: 204 });

/** Checked before the duo is contacted, so made-up addresses never wake one. */
function duoAt({ params }: RouteContext) {
  const { duoId = "" } = params;
  if (!DUO_ID.test(duoId)) throw new HttpError(404, "unavailable");
  return duoObject(duoId);
}

function dayIn({ params }: RouteContext): string {
  const { day = "" } = params;
  if (!isDay(day)) throw new HttpError(404, "unavailable");
  return day;
}

function seatIn({ params }: RouteContext): DuoSeat {
  const { seat } = params;
  if (seat !== "left" && seat !== "right") throw new HttpError(404, "unavailable");
  return seat;
}

async function create({ request }: RouteContext): Promise<Response> {
  await assertSwitchedOn("days");
  const { name } = await readJson(request, createDuoSchema);
  const duoId = randomToken(128);
  return json(await duoObject(duoId).create(duoId, name), 201);
}

async function claim(context: RouteContext): Promise<Response> {
  const duo = duoAt(context);
  const { name, seatKey } = await readJson(context.request, claimDuoSchema);
  unwrap(await duo.claim(bearerToken(context.request), seatKey, name));
  return done();
}

async function view(context: RouteContext): Promise<Response> {
  return json(unwrap(await duoAt(context).view(bearerToken(context.request))));
}

async function add(context: RouteContext): Promise<Response> {
  const duo = duoAt(context);
  const day = dayIn(context);
  const sealed = await readSealed(context.request, MAX_SEALED_HALF_BYTES);
  unwrap(await duo.add(bearerToken(context.request), day, sealed));
  return done();
}

async function read(context: RouteContext): Promise<Response> {
  const duo = duoAt(context);
  const { sealed, isFinal } = unwrap(
    await duo.read(bearerToken(context.request), dayIn(context), seatIn(context)),
  );
  return sealedResponse(sealed, isFinal);
}

async function plan(context: RouteContext): Promise<Response> {
  const duo = duoAt(context);
  const { visit } = await readJson(context.request, visitSchema);
  unwrap(await duo.plan(bearerToken(context.request), visit));
  return done();
}

async function end(context: RouteContext): Promise<Response> {
  unwrap(await duoAt(context).end(bearerToken(context.request)));
  return done();
}

export const duoRoutes: readonly Route[] = [
  route("POST", "/api/duos", create, "CREATE_LIMITER"),
  route("POST", "/api/duos/:duoId/claim", claim, "INVITE_LIMITER"),
  route("GET", "/api/duos/:duoId", view, "EVENT_LIMITER"),
  route("DELETE", "/api/duos/:duoId", end, "EVENT_LIMITER"),
  route("PUT", "/api/duos/:duoId/visit", plan, "EVENT_LIMITER"),
  route("PUT", "/api/duos/:duoId/days/:day", add, "EVENT_LIMITER"),
  route("GET", "/api/duos/:duoId/days/:day/:seat", read, "EVENT_LIMITER"),
];
