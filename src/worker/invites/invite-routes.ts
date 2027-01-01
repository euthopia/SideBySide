import { type InviteLookup, knockSchema, lookupInviteSchema } from "@shared/room/protocol.ts";
import { HttpError, json } from "../http/errors.ts";
import { readJson } from "../http/request.ts";
import { type Route, type RouteContext, route } from "../http/router.ts";
import { roomObject } from "../objects.ts";
import { unwrap } from "../rooms/room-routes.ts";
import { resolveInvitation } from "./invitation.ts";
import { formatInviteKey, parseInviteKey } from "./invite-key.ts";

async function lookupInvite({ request }: RouteContext): Promise<Response> {
  const { invite } = await readJson(request, lookupInviteSchema);
  const key = await resolveInvitation(invite);
  if (!key) return json({ status: "unavailable" } satisfies InviteLookup);

  const found = await roomObject(key.roomId).lookup(key.token);
  if (found.ok)
    return json({ ...found.value, inviteKey: formatInviteKey(key) } satisfies InviteLookup);
  const status = found.refusal === "full" ? "full" : "unavailable";
  return json({ status } satisfies InviteLookup);
}

async function knock({ request }: RouteContext): Promise<Response> {
  const { inviteKey, name } = await readJson(request, knockSchema);
  const key = parseInviteKey(inviteKey);
  if (!key) throw new HttpError(404, "unavailable");
  return json(unwrap(await roomObject(key.roomId).knock(key.token, name)));
}

export const inviteRoutes: readonly Route[] = [
  route("POST", "/api/invites/lookup", lookupInvite, "INVITE_LIMITER"),
  route("POST", "/api/invites/knock", knock, "INVITE_LIMITER"),
];
