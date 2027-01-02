import { DurableObject } from "cloudflare:workers";
import { partnerOf, type Seat } from "@shared/booth/vocabulary.ts";
import { ROOM_MODE, type RoomStep, STEP_BEFORE } from "@shared/ledger/protocol.ts";
import type { RoomCommand } from "@shared/room/commands.ts";
import {
  type ClientMessage,
  type CreateRoomRequest,
  type CreateRoomResponse,
  clientMessageSchema,
  type InviteDetails,
  type InviteLookup,
  MAX_PREVIEW_BYTES,
  ROOM_LIFETIME_MS,
  type RoomCredentials,
} from "@shared/room/protocol.ts";
import { createRoomState } from "@shared/room/transition.ts";
import * as v from "valibot";
import type { Env } from "../env.ts";
import { type Answer, answer, refuse } from "../http/answer.ts";
import { parseJson } from "../http/request.ts";
import { issueInvitation } from "../invites/invitation.ts";
import { displayShortCode } from "../invites/short-code.ts";
import { inviteCodeObject, ledgerObject } from "../objects.ts";
import { hashSecret, isSameHash, randomToken } from "../secrets.ts";
import { type CloseReason, Connections, type Standing } from "./connections.ts";
import { RoomSession, seatHeldBy, transitionContext } from "./room-session.ts";
import { type RoomRecord, RoomStore } from "./room-store.ts";
import { stillStatus } from "./stills.ts";

/** Session descriptions are the largest thing people send as text, at around 10 kB. */
const MAX_TEXT_LENGTH = 64_000;

/**
 * One live session's front door: checks keys and invitations, understands messages, relays what the
 * two phones say to each other, and ends the room. It can be evicted between any two events.
 */
export class RoomObject extends DurableObject<Env> {
  readonly #store: RoomStore;
  readonly #connections: Connections;
  readonly #session: RoomSession;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#store = new RoomStore(ctx.storage);
    this.#connections = new Connections(ctx);
    this.#session = new RoomSession(ctx.storage, this.#store, this.#connections);
  }

  /* ------------------------------------------------------------ Called by the Worker */

  async create(roomId: string, request: CreateRoomRequest): Promise<CreateRoomResponse> {
    const expiresAt = Date.now() + ROOM_LIFETIME_MS;
    const seatKey = randomToken(256);
    const hostKeyHash = await hashSecret(seatKey);
    const invitation = await issueInvitation(roomId, expiresAt);

    this.#store.create({
      roomId,
      state: createRoomState({ ...request, expiresAt }, transitionContext()),
      seatKeyHashes: { host: hostKeyHash, guest: null },
      applicant: null,
      refusedKeyHash: null,
      invitation: { tokenHash: invitation.tokenHash, code: invitation.code },
    });
    await this.#session.scheduleAlarm();
    return {
      roomId,
      seatKey,
      inviteKey: invitation.inviteKey,
      code: displayShortCode(invitation.code),
      expiresAt,
    };
  }

  /** Replaces the invitation, so the old link and code stop working. Host only. */
  async rotateInvite(seatKey: string): Promise<Answer<InviteDetails>> {
    const permission = await this.authorize(seatKey);
    if (!permission.ok) return permission;
    if (permission.value !== "host") return refuse("forbidden");
    const before = this.#store.record;
    if (!before) return refuse("unavailable");

    const { roomId, state } = before;
    const issued = await issueInvitation(roomId, state.expiresAt);
    const record = this.#store.record;
    if (!record) return refuse("unavailable");
    const replaced = record.invitation;
    this.#store.save({
      ...record,
      invitation: { tokenHash: issued.tokenHash, code: issued.code },
    });
    await this.#releaseCode(roomId, replaced.code);
    return answer({
      inviteKey: issued.inviteKey,
      code: displayShortCode(issued.code),
      expiresAt: state.expiresAt,
    });
  }

  async lookup(
    token: string,
  ): Promise<Answer<Omit<InviteLookup & { status: "open" }, "inviteKey">>> {
    const invited = await this.#roomInvitedTo(token);
    if (!invited.ok) return invited;
    const { people, card, expiresAt } = invited.value.state;
    return answer({ status: "open", hostName: people.host?.name ?? "", card, expiresAt });
  }

  async knock(token: string, name: string): Promise<Answer<RoomCredentials>> {
    const seatKey = randomToken(256);
    const keyHash = await hashSecret(seatKey);
    const invited = await this.#roomInvitedTo(token);
    if (!invited.ok) return invited;

    if (await this.#session.knock(name, keyHash)) return refuse("busy");
    return answer({ roomId: invited.value.roomId, seatKey });
  }

  /** Which seat a key belongs to. Someone still knocking has none. */
  async authorize(seatKey: string): Promise<Answer<Seat>> {
    const keyHash = await hashSecret(seatKey);
    const record = this.#store.record;
    if (!record) return refuse("unavailable");
    const seat = seatHeldBy(record, keyHash);
    return seat ? answer(seat) : refuse("unauthorized");
  }

  /** Counts a step for the whole room, the first time either phone reports it and if it is true. */
  async countStep(seatKey: string, step: RoomStep): Promise<Answer<null>> {
    const permission = await this.authorize(seatKey);
    if (!permission.ok) return permission;
    const record = this.#store.record;
    if (!record) return refuse("unavailable");

    const { state, countedSteps = [] } = record;
    const before = STEP_BEFORE[step];
    const isNext = !countedSteps.includes(step) && (!before || countedSteps.includes(before));
    const hasHappened = step === "both_present" ? state.people.guest : state.phase === "finished";
    if (isNext && hasHappened) {
      this.#store.save({ ...record, countedSteps: [...countedSteps, step] });
      this.ctx.waitUntil(ledgerObject().count({ name: step, mode: ROOM_MODE }));
    }
    return answer(null);
  }

  async putStill(seatKey: string, takeId: string, jpeg: Uint8Array): Promise<Answer<null>> {
    const permission = await this.authorize(seatKey);
    if (!permission.ok) return permission;
    const state = this.#store.record?.state;
    const status = state ? stillStatus(state, takeId, permission.value) : "unknown";
    if (status === "unknown") return refuse("unavailable");
    if (status === "awaited") this.#store.putStill(takeId, permission.value, jpeg);
    return answer(null);
  }

  async getPartnerStill(seatKey: string, takeId: string): Promise<Answer<ArrayBuffer>> {
    const permission = await this.authorize(seatKey);
    if (!permission.ok) return permission;
    if (!this.#store.record) return refuse("unavailable");
    const jpeg = this.#store.getStill(takeId, partnerOf(permission.value));
    return jpeg ? answer(jpeg) : refuse("unavailable");
  }

  /** The socket endpoint. Who is calling is settled by the first message, not by the URL. */
  override async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    if (this.#store.record) {
      this.#connections.accept(server, { at: "door", since: Date.now() });
      await this.#session.scheduleAlarm();
    } else {
      // A browser cannot read a failed upgrade's status, so the explanation has to be a close code.
      server.accept();
      this.#connections.close(server, "expired");
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  /* ------------------------------------------------------------ Called by the runtime */

  override async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const standing = this.#connections.standingOf(socket);
    if (!standing) return;
    if (typeof message !== "string") return this.#relayPreview(socket, standing, message);

    const parsed = v.safeParse(
      clientMessageSchema,
      message.length <= MAX_TEXT_LENGTH ? parseJson(message) : undefined,
    );
    if (standing.at === "door") {
      if (!parsed.success || parsed.output.type !== "hello") {
        return this.#connections.close(socket, "unauthorized");
      }
      const { seatKey } = parsed.output;
      // Later messages on this socket must wait until we know who sent them.
      return this.ctx.blockConcurrencyWhile(async () =>
        this.#session.welcome(socket, await hashSecret(seatKey)),
      );
    }
    if (!parsed.success || parsed.output.type === "hello") {
      return this.#connections.close(socket, "protocolError");
    }
    if (standing.at === "seated") return this.#receive(socket, standing.seat, parsed.output);
    if (parsed.output.type === "command" && parsed.output.command.type === "leave") {
      await this.#session.dispatch({ type: "knock-withdrawn", knockId: standing.knockId });
    }
  }

  override async webSocketClose(socket: WebSocket): Promise<void> {
    socket.close();
    await this.#session.noticeAbsences();
  }

  override async webSocketError(): Promise<void> {
    await this.#session.noticeAbsences();
  }

  /** One alarm serves every timeout: whichever is due is handled, then the next one is set. */
  override async alarm(): Promise<void> {
    const record = this.#store.record;
    if (!record) return;
    if (Date.now() >= record.state.expiresAt) return this.#end(() => "expired");
    await this.#session.handleDeadlines();
  }

  /* ------------------------------------------------------------ Messages and endings */

  async #receive(
    socket: WebSocket,
    seat: Seat,
    message: Exclude<ClientMessage, { type: "hello" }>,
  ): Promise<void> {
    switch (message.type) {
      case "clock":
        return this.#connections.send(socket, {
          type: "clock",
          sentAt: message.sentAt,
          serverTime: Date.now(),
        });
      case "signal":
        for (const partner of this.#connections.inSeat(partnerOf(seat))) {
          this.#connections.send(partner, { type: "signal", data: message.data });
        }
        return;
      case "command":
        return this.#obey(socket, seat, message.command);
    }
  }

  #relayPreview(socket: WebSocket, standing: Standing, preview: ArrayBuffer): void {
    if (standing.at === "door") this.#connections.close(socket, "unauthorized");
    if (standing.at !== "seated" || preview.byteLength > MAX_PREVIEW_BYTES) return;
    for (const partner of this.#connections.inSeat(partnerOf(standing.seat))) partner.send(preview);
  }

  async #obey(socket: WebSocket, seat: Seat, command: RoomCommand): Promise<void> {
    if (command.type === "leave") {
      return this.#end((standing) => {
        if (standing.at === "door") return "expired";
        const isOwn = standing.at === "seated" && standing.seat === seat;
        return isOwn ? "done" : "partnerLeft";
      });
    }
    const reason = await this.#session.dispatch({ seat, command });
    if (reason) this.#connections.send(socket, { type: "rejected", command: command.type, reason });
  }

  /** Ends the room for good: says why to everyone connected, then erases all of it. */
  async #end(reasonFor: (standing: Standing) => CloseReason): Promise<void> {
    const record = this.#store.record;
    for (const { socket, standing } of this.#connections.all()) {
      this.#connections.close(socket, reasonFor(standing));
    }
    await this.#store.destroy();
    if (record) await this.#releaseCode(record.roomId, record.invitation.code);
  }

  async #releaseCode(roomId: string, code: string): Promise<void> {
    await inviteCodeObject(code).release(roomId);
  }

  async #roomInvitedTo(token: string): Promise<Answer<RoomRecord>> {
    const tokenHash = await hashSecret(token);
    const record = this.#store.record;
    if (!record || !isSameHash(record.invitation.tokenHash, tokenHash)) {
      return refuse("unavailable");
    }
    return record.state.people.guest ? refuse("full") : answer(record);
  }
}
