import { DurableObject } from "cloudflare:workers";
import {
  type createPartySchema,
  DOOR_STAYS_OPEN_MS,
  MAX_CONTRIBUTIONS_EACH,
  MAX_CONTRIBUTORS,
  type moveDaySchema,
  PARTY_KEPT_MS,
  type PartyView,
} from "@shared/party/protocol.ts";
import type * as v from "valibot";
import type { Env } from "../env.ts";
import { type Answer, answer, refuse } from "../http/answer.ts";
import { hashSecret, isSameHash } from "../secrets.ts";

/** What the organiser’s phone sends to start one. */
type CreateParty = v.InferOutput<typeof createPartySchema>;
type MoveDay = v.InferOutput<typeof moveDaySchema>;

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
/** What parties had nowhere to put when they first began. */
const ADDED_SINCE = `
  CREATE TABLE IF NOT EXISTS pieces (
    contribution TEXT NOT NULL,
    ordinal INTEGER NOT NULL,
    sealed BLOB NOT NULL,
    PRIMARY KEY (contribution, ordinal)
  );
  CREATE TABLE IF NOT EXISTS small_copies (
    contribution TEXT PRIMARY KEY,
    sealed BLOB NOT NULL
  )`;

/** Everything about when a party is follows from when its day is over. */
const datesFrom = (endsAt: number) => ({
  closesAt: endsAt + DOOR_STAYS_OPEN_MS,
  erasedAt: endsAt + PARTY_KEPT_MS,
});

/** One party. Holds sealed strips it cannot read, for one person, until the day it promised. */
export class PartyObject extends DurableObject<Env> {
  #record: PartyRecord | null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#record = ctx.storage.kv.get<PartyRecord>("party") ?? null;
    if (this.#record) ctx.storage.sql.exec(ADDED_SINCE);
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
      ${ADDED_SINCE};
    `);
    await this.#schedule({
      keyHashes: { organiser, guest },
      details,
      keyring,
      ...datesFrom(endsAt),
      isClosedByOrganiser: false,
    });
  }

  async view(key: string): Promise<Answer<PartyView>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    const { details, keyring, closesAt, erasedAt } = record;
    const shared = { details, isOpen: isOpen(record), closesAt, erasedAt };
    if (role === "guest") return answer({ role, ...shared });
    const rows = this.#rows();
    const contributors = numbered(rows);
    return answer({
      role,
      ...shared,
      keyring,
      contributions: rows.map(({ id, at, contributor }) => ({
        id,
        at,
        contributor: contributors.get(nameOf(contributor)) ?? 0,
      })),
      contributors: contributors.size,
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
    if (isNew && numbered(rows).size >= MAX_CONTRIBUTORS) return refuse("full");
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

  /** The first one stays, so nothing already on a wall can be swapped for something else. */
  async addSmallCopy(
    key: string,
    contributorKey: string,
    id: string,
    sealed: Uint8Array,
  ): Promise<Answer<null>> {
    const contributor = await hashSecret(contributorKey);
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    if (caller.value.role !== "guest") return refuse("forbidden");
    // A door that has just closed is no reason to refuse: the strip itself is in.
    const existing = this.#rows().find((row) => row.id === id);
    if (!existing) return refuse("unavailable");
    if (!isFrom(contributor)(existing)) return refuse("forbidden");
    this.ctx.storage.sql.exec(
      "INSERT OR IGNORE INTO small_copies (contribution, sealed) VALUES (?, ?)",
      id,
      sealed,
    );
    return answer(null);
  }

  async readSmallCopy(key: string, id: string): Promise<Answer<ArrayBuffer>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    if (caller.value.role !== "organiser") return refuse("forbidden");
    const [copy] = this.ctx.storage.sql
      .exec<{ sealed: ArrayBuffer }>("SELECT sealed FROM small_copies WHERE contribution = ?", id)
      .toArray();
    return copy ? answer(copy.sealed) : refuse("unavailable");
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
    this.#remove(id);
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

  /** The links stay as they are. A door the organiser closed by hand is still theirs to open. */
  async moveDay(key: string, { details, endsAt }: MoveDay): Promise<Answer<null>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role !== "organiser") return refuse("forbidden");
    const dates = datesFrom(endsAt);
    // Guests gave on the promise of when theirs is deleted.
    if (dates.erasedAt > record.erasedAt && this.#rows().length > 0) return refuse("busy");
    await this.#schedule({ ...record, details, ...dates });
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
    // The day may have moved just as this went off.
    const erasedAt = this.#record?.erasedAt ?? 0;
    if (Date.now() < erasedAt) await this.ctx.storage.setAlarm(erasedAt);
    else await this.#erase();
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

  /** Every trace of it or none. */
  #remove(id: string): void {
    const { sql } = this.ctx.storage;
    this.ctx.storage.transactionSync(() => {
      sql.exec("DELETE FROM contributions WHERE id = ?", id);
      sql.exec("DELETE FROM pieces WHERE contribution = ?", id);
      sql.exec("DELETE FROM small_copies WHERE contribution = ?", id);
      sql.exec("INSERT INTO removed (id) VALUES (?)", id);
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

  /** Saves it, and has it erased on the day it now says. */
  async #schedule(record: PartyRecord): Promise<void> {
    this.#save(record);
    await this.ctx.storage.setAlarm(record.erasedAt);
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

/** A hash as something to look up by. */
const nameOf = (contributor: ArrayBuffer): string => String(new Uint8Array(contributor));

/** Every phone, counted from 1 in the order they came. */
function numbered(rows: readonly ContributionRow[]): ReadonlyMap<string, number> {
  const numbers = new Map<string, number>();
  for (const { contributor } of rows) {
    const name = nameOf(contributor);
    if (!numbers.has(name)) numbers.set(name, numbers.size + 1);
  }
  return numbers;
}
