import { funnelEventSchema, reportSchema } from "@shared/room/protocol.ts";
import { json } from "../http/errors.ts";
import { assertOwner } from "../http/owner.ts";
import { readJson } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { ledgerObject } from "../objects.ts";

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
  await assertOwner(request, env);
  return json(await ledgerObject().summary());
}

export const ledgerRoutes: readonly Route[] = [
  route("POST", "/api/events", recordEvent, "EVENT_LIMITER"),
  route("POST", "/api/reports", fileReport, "EVENT_LIMITER"),
  route("GET", "/api/admin/ledger", readLedger, "INVITE_LIMITER"),
];
