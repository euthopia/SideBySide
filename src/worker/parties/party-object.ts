import { DurableObject } from "cloudflare:workers";
import {
  type createPartySchema,
  DOOR_STAYS_OPEN_MS,
  MAX_CONTRIBUTIONS_EACH,
  MAX_CONTRIBUTORS,
  PARTY_KEPT_MS,
  type PartyView,
} from "@shared/party/protocol.ts";
import type * as v from "valibot";
import type { Env } from "../env.ts";
import { type Answer, answer, refuse } from "../http/answer.ts";
import { hashSecret, isSameHash } from "../secrets.ts";

/** What the organiser’s phone sends to start one. */
type CreateParty = v.InferOutput<typeof createPartySchema>;

interface PartyRecord {
  readonly keyHashes: Readonly<Record<PartyRole, Uint8Array>>;
  readonly details: string;
  readonly keyring: string;
  readonly closesAt: number;
  readonly erasedAt: number;
  readonly isClosedByOrganiser: boolean;
}

type PartyRole = PartyView["role"];
type ContributionRow = { id: string; at: number; contributor: ArrayBuffer };

const isOpen = ({ isClosedByOrganiser, closesAt }: PartyRecord): boolean =>
  !isClosedByOrganiser && Date.now() < closesAt;

/** A row holds 2 MB at most, and a sharp strip is more. The first piece stays with its contribution. */
const PIECE_BYTES = 1_900_000;
const MORE_PIECES = `
  CREATE TABLE IF NOT EXISTS pieces (
    contribution TEXT NOT NULL,
    ordinal INTEGER NOT NULL,
    sealed BLOB NOT NULL,
    PRIMARY KEY (contribution, ordinal)
  )`;

/** One party. Holds sealed strips it cannot read, for one person, until the day it promised. */
export class PartyObject extends DurableObject<Env> {
  #record: PartyRecord | null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#record = ctx.storage.kv.get<PartyRecord>("party") ?? null;
    // Parties from before strips were this sharp have nowhere to put the rest of one.
    if (this.#record) ctx.storage.sql.exec(MORE_PIECES);
  }

  async create({ organiserKey, guestKey, details, keyring, endsAt }: CreateParty): Promise<void> {
    const [organiser, guest] = await Promise.all([hashSecret(organiserKey), hashSecret(guestKey)]);
    this.ctx.storage.sql.exec(`
      CREATE TABLE contributions (
        ordinal INTEGER PRIMARY KEY AUTOINCREMENT,
        id TEXT NOT NULL UNIQUE,
        contributor BLOB NOT NULL,
        at INTEGER NOT NULL,
        sealed BLOB NOT NULL
      );
      CREATE TABLE removed (id TEXT PRIMARY KEY);
      ${MORE_PIECES};
    `);
    const erasedAt = endsAt + PARTY_KEPT_MS;
    this.#save({
      keyHashes: { organiser, guest },
      details,
      keyring,
      closesAt: endsAt + DOOR_STAYS_OPEN_MS,
      erasedAt,
      isClosedByOrganiser: false,
    });
    await this.ctx.storage.setAlarm(erasedAt);
  }

  async view(key: string): Promise<Answer<PartyView>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    const { details, keyring, closesAt, erasedAt } = record;
    const shared = { details, isOpen: isOpen(record), closesAt, erasedAt };
    if (role === "guest") return answer({ role, ...shared });
    const rows = this.#rows();
    const contributors = contributorsIn(rows);
    return answer({
      role,
      ...shared,
      keyring,
      contributions: rows.map(({ id, at, contributor }) => ({
        id,
        at,
        contributor: contributors.findIndex(isFrom(new Uint8Array(contributor))) + 1,
      })),
      contributors: contributors.length,
    });
  }

  async give(
    key: string,
    contributorKey: string,
    id: string,
    sealed: Uint8Array,
  ): Promise<Answer<null>> {
    const contributor = await hashSecret(contributorKey);
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role !== "guest") return refuse("forbidden");
    // A phone that never heard the first answer may ask again after it was removed.
    if (this.#wasRemoved(id)) return answer(null);
    const rows = this.#rows();
    const existing = rows.find((row) => row.id === id);
    if (existing) return isFrom(contributor)(existing) ? answer(null) : refuse("forbidden");
    if (!isOpen(record)) return refuse("forbidden");

    const given = rows.filter(isFrom(contributor)).length;
    const isNew = given === 0;
    if (given >= MAX_CONTRIBUTIONS_EACH) return refuse("full");
    if (isNew && contributorsIn(rows).length >= MAX_CONTRIBUTORS) return refuse("full");
    this.#keep(id, contributor, sealed);
    return answer(null);
  }

  async read(key: string, id: string): Promise<Answer<ArrayBuffer>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    if (caller.value.role !== "organiser") return refuse("forbidden");
    const pieces = this.ctx.storage.sql
      .exec<{ sealed: ArrayBuffer }>(
        `SELECT sealed, 0 AS ordinal FROM contributions WHERE id = ?1
         UNION ALL SELECT sealed, ordinal FROM pieces WHERE contribution = ?1
         ORDER BY ordinal`,
        id,
      )
      .toArray();
    return pieces.length > 0
      ? answer(await new Blob(pieces.map(({ sealed }) => sealed)).arrayBuffer())
      : refuse("unavailable");
  }

  /** Asking twice is fine: what matters is that it is gone. */
  async takeBack(key: string, contributorKey: string, id: string): Promise<Answer<null>> {
    const contributor = await hashSecret(contributorKey);
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const existing = this.#rows().find((row) => row.id === id);
    if (!existing) return answer(null);
    const mayRemove = caller.value.role === "organiser" || isFrom(contributor)(existing);
    if (!mayRemove) return refuse("forbidden");
    this.ctx.storage.sql.exec("DELETE FROM contributions WHERE id = ?", id);
    this.ctx.storage.sql.exec("DELETE FROM pieces WHERE contribution = ?", id);
    this.ctx.storage.sql.exec("INSERT INTO removed (id) VALUES (?)", id);
    return answer(null);
  }

  async setDoor(key: string, open: boolean): Promise<Answer<null>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role !== "organiser") return refuse("forbidden");
    this.#save({ ...record, isClosedByOrganiser: !open });
    return answer(null);
  }

  async end(key: string): Promise<Answer<null>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    if (caller.value.role !== "organiser") return refuse("forbidden");
    await this.#erase();
    return answer(null);
  }

  override async alarm(): Promise<void> {
    await this.#erase();
  }

  /** Everything but the strips, which are too heavy to read just to count them. */
  #rows(): ContributionRow[] {
    return this.ctx.storage.sql
      .exec<ContributionRow>("SELECT id, at, contributor FROM contributions ORDER BY ordinal")
      .toArray();
  }

  /** All of it or none, so a strip can never be half there. */
  #keep(id: string, contributor: Uint8Array, sealed: Uint8Array): void {
    const { sql } = this.ctx.storage;
    this.ctx.storage.transactionSync(() => {
      sql.exec(
        "INSERT INTO contributions (id, contributor, at, sealed) VALUES (?, ?, ?, ?)",
        id,
        contributor,
        Date.now(),
        sealed.subarray(0, PIECE_BYTES),
      );
      for (let at = PIECE_BYTES, ordinal = 1; at < sealed.length; at += PIECE_BYTES, ordinal++) {
        sql.exec(
          "INSERT INTO pieces (contribution, ordinal, sealed) VALUES (?, ?, ?)",
          id,
          ordinal,
          sealed.subarray(at, at + PIECE_BYTES),
        );
      }
    });
  }

  #wasRemoved(id: string): boolean {
    return this.ctx.storage.sql.exec("SELECT 1 FROM removed WHERE id = ?", id).toArray().length > 0;
  }

  async #identify(
    key: string,
  ): Promise<Answer<{ readonly role: PartyRole; readonly record: PartyRecord }>> {
    const hash = await hashSecret(key);
    const record = this.#record;
    // The date was a promise, so it holds even when the clean-up is late.
    if (!record || Date.now() >= record.erasedAt) return refuse("unavailable");
    for (const role of ["organiser", "guest"] as const) {
      if (isSameHash(record.keyHashes[role], hash)) return answer({ role, record });
    }
    return refuse("unauthorized");
  }

  #save(record: PartyRecord): void {
    this.ctx.storage.kv.put("party", record);
    this.#record = record;
  }

  async #erase(): Promise<void> {
    this.#record = null;
    await this.ctx.storage.deleteAll();
  }
}

const isFrom =
  (contributor: Uint8Array) =>
  (row: ContributionRow): boolean =>
    isSameHash(new Uint8Array(row.contributor), contributor);

/** One row for each phone. */
const contributorsIn = (rows: readonly ContributionRow[]): ContributionRow[] =>
  rows.filter((row, index) => rows.findIndex(isFrom(new Uint8Array(row.contributor))) === index);
