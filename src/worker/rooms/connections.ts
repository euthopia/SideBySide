import type { Seat } from "@shared/booth/vocabulary.ts";
import { CLOSE_CODES, type ServerMessage } from "@shared/room/protocol.ts";
import type { RoomState } from "@shared/room/state.ts";

/** Who is on the other end of a socket. Travels with the socket, so it survives hibernation. */
export type Standing =
  /** Connected but has not said hello. */
  | { readonly at: "door"; readonly since: number }
  | { readonly at: "knocking"; readonly knockId: string }
  | { readonly at: "seated"; readonly seat: Seat };

export type CloseReason = keyof typeof CLOSE_CODES | "done";

const NORMAL_CLOSURE = 1000;

/** The room's open sockets. Ones that are closing no longer count and are never listed. */
export class Connections {
  readonly #ctx: DurableObjectState;

  constructor(ctx: DurableObjectState) {
    this.#ctx = ctx;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  accept(socket: WebSocket, standing: Standing): void {
    this.#ctx.acceptWebSocket(socket);
    this.assign(socket, standing);
  }

  assign(socket: WebSocket, standing: Standing): void {
    socket.serializeAttachment(standing);
  }

  /**
   * Who sent a message. Someone who spoke and hung up at once is already closing by the time it is
   * read, and still counts. A socket the room itself closed has no standing left.
   */
  standingOf(socket: WebSocket): Standing | null {
    return socket.deserializeAttachment();
  }

  all(): { readonly socket: WebSocket; readonly standing: Standing }[] {
    return this.#ctx.getWebSockets().flatMap((socket) => {
      const standing = this.standingOf(socket);
      return standing && socket.readyState === WebSocket.OPEN ? [{ socket, standing }] : [];
    });
  }

  inSeat(seat: Seat): WebSocket[] {
    return this.#where((standing) => standing.at === "seated" && standing.seat === seat);
  }

  withKnock(knockId: string): WebSocket[] {
    return this.#where((standing) => standing.at === "knocking" && standing.knockId === knockId);
  }

  /** Sends the state to everyone with a seat, and to nobody else. */
  broadcast(state: RoomState): void {
    for (const { socket, standing } of this.all()) {
      if (standing.at === "seated") this.send(socket, { type: "room", seat: standing.seat, state });
    }
  }

  /** Whoever is waiting should know whether anyone could answer. */
  tellDoor(hostHere: boolean): void {
    for (const { socket, standing } of this.all()) {
      if (standing.at === "knocking") this.send(socket, { type: "knocking", hostHere });
    }
  }

  send(socket: WebSocket, message: ServerMessage): void {
    if (socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify(message));
  }

  close(socket: WebSocket, reason: CloseReason): void {
    socket.serializeAttachment(null);
    if (socket.readyState !== WebSocket.OPEN) return;
    socket.close(reason === "done" ? NORMAL_CLOSURE : CLOSE_CODES[reason], reason);
  }

  #where(test: (standing: Standing) => boolean): WebSocket[] {
    return this.all()
      .filter(({ standing }) => test(standing))
      .map(({ socket }) => socket);
  }
}
