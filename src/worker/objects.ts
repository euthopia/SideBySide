import { exports } from "cloudflare:workers";
import type { DuoObject } from "./days/duo-object.ts";
import type { HeartObject } from "./hearts/heart-object.ts";
import type { InviteCodeObject } from "./invites/invite-code-object.ts";
import type { LedgerObject } from "./ledger/ledger-object.ts";
import type { PartyObject } from "./parties/party-object.ts";
import type { RoomObject } from "./rooms/room-object.ts";

/** How each Durable Object is addressed. Return types are explicit because the classes import this. */

export const roomObject = (roomId: string): DurableObjectStub<RoomObject> =>
  exports.RoomObject.getByName(roomId);

export const inviteCodeObject = (code: string): DurableObjectStub<InviteCodeObject> =>
  exports.InviteCodeObject.getByName(code);

export const ledgerObject = (): DurableObjectStub<LedgerObject> =>
  exports.LedgerObject.getByName("main");

export const heartObject = (heartId: string): DurableObjectStub<HeartObject> =>
  exports.HeartObject.getByName(heartId);

export const duoObject = (duoId: string): DurableObjectStub<DuoObject> =>
  exports.DuoObject.getByName(duoId);

export const partyObject = (partyId: string): DurableObjectStub<PartyObject> =>
  exports.PartyObject.getByName(partyId);
