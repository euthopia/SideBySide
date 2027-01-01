import { DurableObject } from "cloudflare:workers";
import {
  type CreateHeartResponse,
  HEART_LIFETIME_MS,
  type HeartRole,
  type HeartStatus,
  type HeartView,
} from "@shared/heart/protocol.ts";
import type { Env } from "../env.ts";
import { type Answer, answer, refuse } from "../http/answer.ts";
import { hashSecret, isSameHash, randomToken } from "../secrets.ts";

interface HeartRecord {
  readonly status: HeartStatus;
  readonly expiresAt: number;
  readonly keyHashes: Readonly<Record<HeartRole, Uint8Array | null>>;
}

/** Whose turn it is to read the one packet held at each stage. */
const READER: Readonly<Record<HeartStatus, HeartRole | null>> = {
  waiting: null,
  claimed: "recipient",
  answered: "sender",
  finished: null,
};

/**
 * One half-heart on its way to being finished. Holds at most one sealed packet at a time, for as
 * long as someone still has to read it and never longer than seven days.
 */
export class HeartObject extends DurableObject<Env> {
  #record: HeartRecord | null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#record = ctx.storage.kv.get<HeartRecord>("heart") ?? null;
  }

  async create(heartId: string, packet: Uint8Array): Promise<CreateHeartResponse> {
    const senderKey = randomToken(256);
    const claimKey = randomToken(256);
    const [sender, invited] = await Promise.all([hashSecret(senderKey), hashSecret(claimKey)]);
    const expiresAt = Date.now() + HEART_LIFETIME_MS;

    this.ctx.storage.sql.exec("CREATE TABLE packet (id INTEGER PRIMARY KEY, sealed BLOB NOT NULL)");
    this.#hold(packet);
    this.#save({ status: "waiting", expiresAt, keyHashes: { sender, invited, recipient: null } });
    await this.ctx.storage.setAlarm(expiresAt);
    return { heartId, senderKey, claimKey, expiresAt };
  }

  async view(key: string): Promise<Answer<HeartView>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    return answer({ role, status: record.status, expiresAt: record.expiresAt });
  }

  /** The first person to accept is the only one. The link stops working for everyone else. */
  async claim(claimKey: string, recipientKey: string): Promise<Answer<null>> {
    const recipient = await hashSecret(recipientKey);
    const caller = await this.#identify(claimKey);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role !== "invited") return refuse("forbidden");
    if (record.status === "waiting") {
      this.#save({ ...record, status: "claimed", keyHashes: { ...record.keyHashes, recipient } });
      return answer(null);
    }
    const isSamePerson = isSameHash(record.keyHashes.recipient ?? new Uint8Array(), recipient);
    return isSamePerson ? answer(null) : refuse("full");
  }

  async read(key: string): Promise<Answer<ArrayBuffer>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (READER[record.status] !== role) return refuse("forbidden");
    const [row] = this.ctx.storage.sql
      .exec<{ sealed: ArrayBuffer }>("SELECT sealed FROM packet")
      .toArray();
    return row ? answer(row.sealed) : refuse("unavailable");
  }

  /** Takes the place of the first half, which both people now have inside this packet. */
  async reply(recipientKey: string, packet: Uint8Array): Promise<Answer<null>> {
    const caller = await this.#identify(recipientKey);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role !== "recipient") return refuse("forbidden");
    // A repeat after a lost response has nothing left to do.
    if (record.status !== "claimed") return answer(null);
    this.#hold(packet);
    this.#save({ ...record, status: "answered" });
    return answer(null);
  }

  async confirmSaved(senderKey: string): Promise<Answer<null>> {
    const caller = await this.#identify(senderKey);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role !== "sender") return refuse("forbidden");
    if (record.status === "answered") {
      this.ctx.storage.sql.exec("DELETE FROM packet");
      this.#save({ ...record, status: "finished" });
    }
    return answer(null);
  }

  /** Withdrawn by the sender, or declined. Someone holding an old link cannot end it for the rest. */
  async end(key: string): Promise<Answer<null>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role === "invited" && record.status !== "waiting") return refuse("forbidden");
    await this.#erase();
    return answer(null);
  }

  override async alarm(): Promise<void> {
    await this.#erase();
  }

  async #identify(
    key: string,
  ): Promise<Answer<{ readonly role: HeartRole; readonly record: HeartRecord }>> {
    const hash = await hashSecret(key);
    const record = this.#record;
    if (!record || Date.now() >= record.expiresAt) return refuse("unavailable");
    const { sender, recipient, invited } = record.keyHashes;
    const owners = { sender, recipient, invited };
    for (const role of ["sender", "recipient", "invited"] as const) {
      const known = owners[role];
      if (known && isSameHash(known, hash)) return answer({ role, record });
    }
    return refuse("unauthorized");
  }

  #hold(packet: Uint8Array): void {
    this.ctx.storage.sql.exec("INSERT OR REPLACE INTO packet (id, sealed) VALUES (1, ?)", packet);
  }

  #save(record: HeartRecord): void {
    this.ctx.storage.kv.put("heart", record);
    this.#record = record;
  }

  async #erase(): Promise<void> {
    this.#record = null;
    await this.ctx.storage.deleteAll();
  }
}
