import { DurableObject } from "cloudflare:workers";
import type { Env } from "../env.ts";
import { parseInviteKey } from "./invite-key.ts";

interface Reservation {
  readonly inviteKey: string;
  readonly expiresAt: number;
}

/** One short code. Remembers which invitation it stands for until that invitation expires. */
export class InviteCodeObject extends DurableObject<Env> {
  /** False when the code already stands for another invitation. */
  async reserve(inviteKey: string, expiresAt: number): Promise<boolean> {
    if (this.#current()) return false;
    this.ctx.storage.kv.put<Reservation>("reservation", { inviteKey, expiresAt });
    await this.ctx.storage.setAlarm(expiresAt);
    return true;
  }

  resolve(): string | null {
    return this.#current()?.inviteKey ?? null;
  }

  /** Only the room that holds the code can give it up. */
  async release(roomId: string): Promise<void> {
    const reservation = this.#current();
    if (!reservation || parseInviteKey(reservation.inviteKey)?.roomId !== roomId) return;
    await this.ctx.storage.deleteAll();
  }

  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }

  #current(): Reservation | null {
    const reservation = this.ctx.storage.kv.get<Reservation>("reservation");
    return reservation && reservation.expiresAt > Date.now() ? reservation : null;
  }
}
