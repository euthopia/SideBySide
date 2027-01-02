import { SWITCHES, type SwitchBoard } from "@shared/switches.ts";
import * as v from "valibot";
import { HttpError, json } from "../http/errors.ts";
import { assertOwner } from "../http/owner.ts";
import { readJson } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { ledgerObject } from "../objects.ts";
import { switchedOff } from "./switches.ts";

const switchName = v.picklist(SWITCHES);
const setSwitchSchema = v.object({ on: v.boolean() });

/** Every visit asks, so browsers may reuse an answer for a minute. */
async function readSwitches(): Promise<Response> {
  const board: SwitchBoard = { off: await switchedOff() };
  return Response.json(board, { headers: { "cache-control": "public, max-age=60" } });
}

async function setSwitch({ request, env, params }: RouteContext): Promise<Response> {
  await assertOwner(request, env);
  const name = v.safeParse(switchName, params.name);
  if (!name.success) throw new HttpError(404, "not-found");
  const { on } = await readJson(request, setSwitchSchema);
  const ledger = ledgerObject();
  await ledger.setSwitch(name.output, on);
  const board: SwitchBoard = { off: await ledger.switchedOff() };
  return json(board);
}

export const switchRoutes: readonly Route[] = [
  route("GET", "/api/switches", readSwitches),
  route("PUT", "/api/admin/switches/:name", setSwitch, "INVITE_LIMITER"),
];
