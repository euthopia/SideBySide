import { funnelEventSchema, reportSchema } from "@shared/room/protocol.ts";
import { HttpError, json } from "../http/errors.ts";
import { bearerToken, readJson } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { ledgerObject } from "../objects.ts";
import { hashSecret, isSameHash } from "../secrets.ts";

const accepted = (): Response => new Response(null, { status: 202 });

async function recordEvent({ request, waitUntil }: RouteContext): Promise<Response> {
  const event = await readJson(request, funnelEventSchema);
  waitUntil(ledgerObject().count(event));
  return accepted();
}

async function fileReport({ request }: RouteContext): Promise<Response> {
  await ledgerObject().file(await readJson(request, reportSchema));
  return accepted();
}

async function readLedger({ request, env }: RouteContext): Promise<Response> {
  if (!env.ADMIN_TOKEN) throw new HttpError(404, "not-found");
  const [given, expected] = await Promise.all([
    hashSecret(bearerToken(request)),
    hashSecret(env.ADMIN_TOKEN),
  ]);
  if (!isSameHash(given, expected)) throw new HttpError(401, "unauthorized");
  return json(await ledgerObject().summary());
}

export const ledgerRoutes: readonly Route[] = [
  route("POST", "/api/events", recordEvent, "EVENT_LIMITER"),
  route("POST", "/api/reports", fileReport, "EVENT_LIMITER"),
  route("GET", "/api/admin/ledger", readLedger, "EVENT_LIMITER"),
];
