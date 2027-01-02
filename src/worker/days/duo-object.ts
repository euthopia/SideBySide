import { DurableObject } from "cloudflare:workers";
import { addDays, type Day, isOpenSomewhere } from "@shared/days/calendar.ts";
import {
  type CreateDuoResponse,
  type DayEntry,
  type DuoRole,
  type DuoSeat,
  type DuoView,
  HALF_LIFETIME_DAYS,
  IDLE_LIFETIME_DAYS,
} from "@shared/days/protocol.ts";
import type { Env } from "../env.ts";
import { type Answer, answer, refuse } from "../http/answer.ts";
import { hashSecret, isSameHash, randomToken } from "../secrets.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

interface DuoRecord {
  readonly names: { readonly left: string; readonly right: string | null };
  readonly keyHashes: Readonly<Record<DuoRole, Uint8Array | null>>;
  readonly finished: number;
  readonly touchedAt: number;
  /** Missing from pairs made before visits existed. */
  readonly visit?: string | null;
}

type DayRow = { day: Day; left: number; right: number; ordinal: number | null };

const otherSeat = (seat: DuoSeat): DuoSeat => (seat === "left" ? "right" : "left");

/** Two people's days. Holds sealed halves for a while, and a count of the days they finished. */
export class DuoObject extends DurableObject<Env> {
  #record: DuoRecord | null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#record = ctx.storage.kv.get<DuoRecord>("duo") ?? null;
  }

  async create(duoId: string, name: string): Promise<CreateDuoResponse> {
    const seatKey = randomToken(256);
    const claimKey = randomToken(256);
    const [left, invited] = await Promise.all([hashSecret(seatKey), hashSecret(claimKey)]);
    this.ctx.storage.sql.exec(`
      CREATE TABLE halves (
        day TEXT NOT NULL,
        seat TEXT NOT NULL,
        sealed BLOB NOT NULL,
        PRIMARY KEY (day, seat)
      ) WITHOUT ROWID;
      CREATE TABLE finished_days (day TEXT PRIMARY KEY, ordinal INTEGER NOT NULL) WITHOUT ROWID;
    `);
    this.#save({
      names: { left: name, right: null },
      keyHashes: { left, right: null, invited },
      finished: 0,
      touchedAt: Date.now(),
    });
    await this.ctx.storage.setAlarm(Date.now() + DAY_MS);
    return { duoId, seatKey, claimKey };
  }

  async claim(claimKey: string, seatKey: string, name: string): Promise<Answer<null>> {
    const right = await hashSecret(seatKey);
    const caller = await this.#identify(claimKey);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role !== "invited") return refuse("forbidden");
    const taken = record.keyHashes.right;
    if (taken) return isSameHash(taken, right) ? answer(null) : refuse("full");
    this.#save({
      ...record,
      names: { ...record.names, right: name },
      keyHashes: { ...record.keyHashes, right },
      touchedAt: Date.now(),
    });
    return answer(null);
  }

  async view(key: string): Promise<Answer<DuoView>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role === "invited" && record.keyHashes.right) return refuse("full");
    const { names, finished, visit = null } = record;
    return answer(
      role === "invited"
        ? { role, names, finished, days: [], visit: null }
        : { role, names, finished, days: this.#days(), visit },
    );
  }

  async add(seatKey: string, day: Day, sealed: Uint8Array): Promise<Answer<null>> {
    const caller = await this.#identify(seatKey);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role === "invited" || !isOpenSomewhere(day, Date.now())) return refuse("forbidden");
    const entry = this.#entry(day);
    // Once both have seen it, changing it would change someone's memory.
    if (entry?.ordinal) return entry[role] ? answer(null) : refuse("forbidden");

    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO halves (day, seat, sealed) VALUES (?, ?, ?)",
      day,
      role,
      sealed,
    );
    const isFinished = entry?.[otherSeat(role)] ?? false;
    const finished = record.finished + (isFinished ? 1 : 0);
    if (isFinished) {
      this.ctx.storage.sql.exec(
        "INSERT INTO finished_days (day, ordinal) VALUES (?, ?)",
        day,
        finished,
      );
    }
    this.#save({ ...record, finished, touchedAt: Date.now() });
    return answer(null);
  }

  /** Either of them can set the next visit, move it or clear it. */
  async plan(seatKey: string, visit: string | null): Promise<Answer<null>> {
    const caller = await this.#identify(seatKey);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role === "invited") return refuse("forbidden");
    this.#save({ ...record, visit, touchedAt: Date.now() });
    return answer(null);
  }

  async read(
    seatKey: string,
    day: Day,
    seat: DuoSeat,
  ): Promise<Answer<{ sealed: ArrayBuffer; isFinal: boolean }>> {
    const caller = await this.#identify(seatKey);
    if (!caller.ok) return caller;
    const { role } = caller.value;
    if (role === "invited") return refuse("forbidden");
    // Nobody sees what the other did before doing it themselves.
    const isFinal = Boolean(this.#entry(day)?.ordinal);
    if (seat !== role && !isFinal) return refuse("forbidden");
    const [row] = this.ctx.storage.sql
      .exec<{ sealed: ArrayBuffer }>(
        "SELECT sealed FROM halves WHERE day = ? AND seat = ?",
        day,
        seat,
      )
      .toArray();
    return row ? answer({ sealed: row.sealed, isFinal }) : refuse("unavailable");
  }

  async end(key: string): Promise<Answer<null>> {
    const caller = await this.#identify(key);
    if (!caller.ok) return caller;
    const { role, record } = caller.value;
    if (role === "invited" && record.keyHashes.right) return refuse("forbidden");
    await this.#erase();
    return answer(null);
  }

  /** Once a day: old photos go, and a pair that has gone quiet goes altogether. */
  override async alarm(): Promise<void> {
    const record = this.#record;
    if (!record) return;
    if (Date.now() >= record.touchedAt + IDLE_LIFETIME_DAYS * DAY_MS) return this.#erase();
    const today = new Date().toISOString().slice(0, 10);
    const oldest = addDays(today, -HALF_LIFETIME_DAYS);
    this.ctx.storage.sql.exec("DELETE FROM halves WHERE day < ?", oldest);
    this.ctx.storage.sql.exec("DELETE FROM finished_days WHERE day < ?", oldest);
    await this.ctx.storage.setAlarm(Date.now() + DAY_MS);
  }

  #days(): DayEntry[] {
    return this.ctx.storage.sql
      .exec<DayRow>(
        `SELECT halves.day AS day, MAX(seat = 'left') AS left, MAX(seat = 'right') AS right, ordinal
         FROM halves LEFT JOIN finished_days ON finished_days.day = halves.day
         GROUP BY halves.day ORDER BY halves.day`,
      )
      .toArray()
      .map(({ left, right, ...entry }) => ({ ...entry, left: left === 1, right: right === 1 }));
  }

  #entry(day: Day): DayEntry | undefined {
    return this.#days().find((entry) => entry.day === day);
  }

  async #identify(
    key: string,
  ): Promise<Answer<{ readonly role: DuoRole; readonly record: DuoRecord }>> {
    const hash = await hashSecret(key);
    const record = this.#record;
    if (!record) return refuse("unavailable");
    for (const role of ["left", "right", "invited"] as const) {
      const known = record.keyHashes[role];
      if (known && isSameHash(known, hash)) return answer({ role, record });
    }
    return refuse("unauthorized");
  }

  #save(record: DuoRecord): void {
    this.ctx.storage.kv.put("duo", record);
    this.#record = record;
  }

  async #erase(): Promise<void> {
    this.#record = null;
    await this.ctx.storage.deleteAll();
  }
}
