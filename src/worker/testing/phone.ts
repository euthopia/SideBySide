import type { RoomCommand } from "@shared/room/commands.ts";
import type { ClientMessage, RoomCredentials, ServerMessage } from "@shared/room/protocol.ts";
import type { RoomState } from "@shared/room/state.ts";
import { expect, vi } from "vitest";
import { call, createRoom, knockForKey } from "./api.ts";

/** One person's phone: a real WebSocket, and everything the room has said to it so far. */
export class Phone {
  readonly messages: ServerMessage[] = [];
  readonly previews: ArrayBuffer[] = [];
  readonly texts: string[] = [];
  closeCode: number | null = null;
  readonly #socket: WebSocket;

  private constructor(socket: WebSocket) {
    this.#socket = socket;
    socket.addEventListener("message", ({ data }) => this.#receive(data));
    socket.addEventListener("close", ({ code }) => {
      this.closeCode = code;
    });
    socket.binaryType = "arraybuffer";
    socket.accept();
  }

  /** Opens a socket without introducing itself. */
  static async dial(roomId: string): Promise<Phone> {
    const response = await call(`/api/rooms/${roomId}/socket`, {
      headers: { upgrade: "websocket" },
    });
    if (!response.webSocket) throw new Error(`No socket: ${response.status}`);
    return new Phone(response.webSocket);
  }

  static async join({ roomId, seatKey }: RoomCredentials): Promise<Phone> {
    const phone = await Phone.dial(roomId);
    phone.say({ type: "hello", seatKey });
    return phone;
  }

  #receive(data: unknown): void {
    if (data instanceof ArrayBuffer) this.previews.push(data);
    else if (data === "pong") this.texts.push(data);
    else this.messages.push(JSON.parse(String(data)));
  }

  say(message: ClientMessage): void {
    this.sendRaw(JSON.stringify(message));
  }

  do(command: RoomCommand): void {
    this.say({ type: "command", command });
  }

  sendRaw(data: string | ArrayBuffer): void {
    this.#socket.send(data);
  }

  hangUp(): void {
    this.#socket.close(1000, "bye");
  }

  get room(): RoomState | null {
    const latest = this.messages.findLast((message) => message.type === "room");
    return latest?.type === "room" ? latest.state : null;
  }

  /** Waits for the newest room state to satisfy the test, and returns it. */
  sees(test: (state: RoomState) => boolean): Promise<RoomState> {
    return vi.waitFor(() => {
      const { room } = this;
      if (!room || !test(room)) throw new Error(`Not seen yet; phase is ${room?.phase}`);
      return room;
    });
  }

  hears<T extends ServerMessage["type"]>(type: T): Promise<Extract<ServerMessage, { type: T }>> {
    return vi.waitFor(() => {
      const isWanted = (m: ServerMessage): m is Extract<ServerMessage, { type: T }> =>
        m.type === type;
      const message = this.messages.find(isWanted);
      if (!message) throw new Error(`No ${type} message yet`);
      return message;
    });
  }

  async isClosedWith(code: number): Promise<void> {
    await vi.waitFor(() => expect(this.closeCode).toBe(code));
  }
}

export interface Couple {
  readonly roomId: string;
  readonly inviteKey: string;
  readonly code: string;
  readonly hostKeys: RoomCredentials;
  readonly guestKeys: RoomCredentials;
  readonly host: Phone;
  readonly guest: Phone;
}

/** Two people connected to one room, lined up and about to begin. */
export async function seatCouple(): Promise<Couple> {
  const hostKeys = await createRoom();
  const host = await Phone.join(hostKeys);
  const guestKeys = await knockForKey(hostKeys.inviteKey);
  const guest = await Phone.join(guestKeys);
  await guest.hears("knocking");
  const { knock } = await host.sees((room) => room.knock !== null);
  host.do({ type: "admit", knockId: knock?.id ?? "" });
  await Promise.all([host, guest].map((phone) => phone.sees((room) => room.phase === "framing")));
  const { roomId, inviteKey, code } = hostKeys;
  return { roomId, inviteKey, code, hostKeys, guestKeys, host, guest };
}

export async function startShooting({ host, guest }: Couple): Promise<string> {
  host.do({ type: "set-pace", pace: "auto" });
  for (const phone of [host, guest]) phone.do({ type: "set-ready", ready: true });
  await host.sees(({ people }) => Boolean(people.host?.ready && people.guest?.ready));
  host.do({ type: "start" });
  return openShot(host);
}

const openShot = async (phone: Phone, previous?: string): Promise<string> => {
  const { shot } = await phone.sees((room) => room.shot !== null && room.shot.id !== previous);
  return shot?.id ?? "";
};

/** Plays one exposure on both phones, without waiting for the countdown. */
export async function exposeShot({ host, guest }: Couple, shotId: string): Promise<void> {
  for (const phone of [host, guest]) phone.do({ type: "acknowledge-shot", shotId });
  await host.sees(({ shot }) => shot?.fireAt !== null);
  for (const phone of [host, guest]) phone.do({ type: "report-capture", shotId, ok: true });
  await Promise.all([host, guest].map((phone) => phone.sees(({ shot }) => shot?.id !== shotId)));
}
