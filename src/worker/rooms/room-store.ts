import type { Seat } from "@shared/booth/vocabulary.ts";
import type { RoomStep } from "@shared/ledger/protocol.ts";
import { ALL_PRIVATE } from "@shared/room/rules/decorating.ts";
import type { RoomState } from "@shared/room/state.ts";
import { stillStatus } from "./stills.ts";

/** Someone at the door. Their key becomes the guest's if the host lets them in. */
export interface Applicant {
  readonly knockId: string;
  readonly keyHash: Uint8Array;
  /** When they were last seen leaving, or null while they are connected. */
  readonly absentSince: number | null;
}

export interface RoomRecord {
  readonly roomId: string;
  readonly state: RoomState;
  readonly seatKeyHashes: Readonly<Record<Seat, Uint8Array | null>>;
  readonly applicant: Applicant | null;
  /** The last key refused at the door, so its owner hears why even if their socket opens late. */
  readonly refusedKeyHash: Uint8Array | null;
  readonly invitation: { readonly tokenHash: Uint8Array; readonly code: string };
  /** Funnel steps already counted for this room, so a second phone or a reload adds nothing. */
  readonly countedSteps?: readonly RoomStep[];
}

/** A room opened before a release may not know everything that release added. */
const upToDate = (record: RoomRecord): RoomRecord => ({
  ...record,
  state: {
    ...record.state,
    secret: record.state.secret ?? false,
    pace: record.state.pace ?? "step",
    look: {
      ...record.state.look,
      film: record.state.look.film ?? "original",
      strength: record.state.look.strength ?? "full",
    },
    sharing: { ...ALL_PRIVATE, ...record.state.sharing },
  },
});

/**
 * Everything a room remembers. Nothing is written until `create`, and nothing is left after
 * `destroy`, so asking about a room that does not exist costs no storage.
 */
export class RoomStore {
  readonly #storage: DurableObjectStorage;
  #record: RoomRecord | null;

  constructor(storage: DurableObjectStorage) {
    this.#storage = storage;
    const record = storage.kv.get<RoomRecord>("room");
    this.#record = record ? upToDate(record) : null;
  }

  get record(): RoomRecord | null {
    return this.#record;
  }

  create(record: RoomRecord): void {
    this.#storage.sql.exec(`
      CREATE TABLE stills (
        take_id TEXT NOT NULL,
        seat TEXT NOT NULL,
        jpeg BLOB NOT NULL,
        PRIMARY KEY (take_id, seat)
      )
    `);
    this.save(record);
  }

  /** Also drops every still the new state no longer waits for. */
  save(record: RoomRecord): void {
    this.#storage.kv.put("room", record);
    this.#record = record;
    const stored = this.#storage.sql
      .exec<{ takeId: string; seat: Seat }>("SELECT take_id AS takeId, seat FROM stills")
      .toArray();
    for (const { takeId, seat } of stored) {
      if (stillStatus(record.state, takeId, seat) === "awaited") continue;
      this.#storage.sql.exec("DELETE FROM stills WHERE take_id = ? AND seat = ?", takeId, seat);
    }
  }

  putStill(takeId: string, seat: Seat, jpeg: Uint8Array): void {
    this.#storage.sql.exec(
      "INSERT OR REPLACE INTO stills (take_id, seat, jpeg) VALUES (?, ?, ?)",
      takeId,
      seat,
      jpeg,
    );
  }

  getStill(takeId: string, seat: Seat): ArrayBuffer | null {
    const [row] = this.#storage.sql
      .exec<{ jpeg: ArrayBuffer }>(
        "SELECT jpeg FROM stills WHERE take_id = ? AND seat = ?",
        takeId,
        seat,
      )
      .toArray();
    return row?.jpeg ?? null;
  }

  /** Erases the room, its stills and its alarm. */
  async destroy(): Promise<void> {
    this.#record = null;
    await this.#storage.deleteAll();
  }
}
