import { phoneKeySchema } from "@shared/access/key.ts";
import {
  CONTRIBUTOR_HEADER,
  createPartySchema,
  doorSchema,
  MAX_SEALED_CONTRIBUTION_BYTES,
  MAX_SEALED_SMALL_COPY_BYTES,
  moveDaySchema,
  PLANNED_AHEAD_MS,
} from "@shared/party/protocol.ts";
import * as v from "valibot";
import { unwrap } from "../http/answer.ts";
import { done, HttpError, json } from "../http/errors.ts";
import { objectId } from "../http/object-id.ts";
import { bearerToken, readJson, readSealed } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { sealedResponse } from "../http/sealed-response.ts";
import { partyObject } from "../objects.ts";
import { randomToken } from "../secrets.ts";
import { assertSwitchedOn } from "../switches/switches.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

const partyAt = ({ params: { partyId } }: RouteContext) => partyObject(objectId(partyId));
const contributionIn = ({ params: { id } }: RouteContext): string => objectId(id);

/** An empty string when absent, which no contribution came from. */
const contributorIn = ({ request }: RouteContext): string =>
  request.headers.get(CONTRIBUTOR_HEADER) ?? "";

/** Whoever gives something says which phone they are. */
function giverIn(context: RouteContext): string {
  const contributor = contributorIn(context);
  if (!v.is(phoneKeySchema, contributor)) throw new HttpError(400, "invalid-request");
  return contributor;
}

/** Not over yet, and not too far away. A day is allowed for where in the world it is. */
function assertPlannable(endsAt: number): void {
  const endsIn = endsAt - Date.now();
  if (endsIn <= 0 || endsIn > PLANNED_AHEAD_MS + DAY_MS) {
    throw new HttpError(400, "invalid-request");
  }
}

async function create({ request }: RouteContext): Promise<Response> {
  await assertSwitchedOn("parties");
  const plan = await readJson(request, createPartySchema);
  assertPlannable(plan.endsAt);
  if (plan.organiserKey === plan.guestKey) throw new HttpError(400, "invalid-request");
  const partyId = randomToken(128);
  await partyObject(partyId).create(plan);
  return json({ partyId }, 201);
}

async function view(context: RouteContext): Promise<Response> {
  return json(unwrap(await partyAt(context).view(bearerToken(context.request))));
}

async function give(context: RouteContext): Promise<Response> {
  const party = partyAt(context);
  const id = contributionIn(context);
  const contributor = giverIn(context);
  const sealed = await readSealed(context.request, MAX_SEALED_CONTRIBUTION_BYTES);
  unwrap(await party.give(bearerToken(context.request), contributor, id, sealed));
  return done();
}

async function read(context: RouteContext): Promise<Response> {
  const party = partyAt(context);
  const key = bearerToken(context.request);
  return sealedResponse(unwrap(await party.read(key, contributionIn(context))));
}

async function addSmallCopy(context: RouteContext): Promise<Response> {
  const party = partyAt(context);
  const id = contributionIn(context);
  const contributor = giverIn(context);
  const sealed = await readSealed(context.request, MAX_SEALED_SMALL_COPY_BYTES);
  unwrap(await party.addSmallCopy(bearerToken(context.request), contributor, id, sealed));
  return done();
}

async function readSmallCopy(context: RouteContext): Promise<Response> {
  const party = partyAt(context);
  const key = bearerToken(context.request);
  return sealedResponse(unwrap(await party.readSmallCopy(key, contributionIn(context))));
}

async function takeBack(context: RouteContext): Promise<Response> {
  const party = partyAt(context);
  const key = bearerToken(context.request);
  unwrap(await party.takeBack(key, contributorIn(context), contributionIn(context)));
  return done();
}

async function setDoor(context: RouteContext): Promise<Response> {
  const party = partyAt(context);
  const { open } = await readJson(context.request, doorSchema);
  unwrap(await party.setDoor(bearerToken(context.request), open));
  return done();
}

async function moveDay(context: RouteContext): Promise<Response> {
  const party = partyAt(context);
  const move = await readJson(context.request, moveDaySchema);
  assertPlannable(move.endsAt);
  unwrap(await party.moveDay(bearerToken(context.request), move));
  return done();
}

async function end(context: RouteContext): Promise<Response> {
  unwrap(await partyAt(context).end(bearerToken(context.request)));
  return done();
}

const CONTRIBUTION = "/api/parties/:partyId/contributions/:id";
const SMALL_COPY = `${CONTRIBUTION}/small`;

export const partyRoutes: readonly Route[] = [
  route("POST", "/api/parties", create, "CREATE_LIMITER"),
  route("GET", "/api/parties/:partyId", view, "PARTY_LIMITER"),
  route("DELETE", "/api/parties/:partyId", end, "PARTY_LIMITER"),
  route("PUT", "/api/parties/:partyId/door", setDoor, "PARTY_LIMITER"),
  route("PUT", "/api/parties/:partyId/day", moveDay, "PARTY_LIMITER"),
  route("PUT", CONTRIBUTION, give, "PARTY_LIMITER"),
  route("GET", CONTRIBUTION, read, "PARTY_LIMITER"),
  route("DELETE", CONTRIBUTION, takeBack, "PARTY_LIMITER"),
  route("PUT", SMALL_COPY, addSmallCopy, "PARTY_LIMITER"),
  route("GET", SMALL_COPY, readSmallCopy, "PARTY_LIMITER"),
];
