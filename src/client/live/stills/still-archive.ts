import type { Seat } from "@shared/booth/vocabulary.ts";
import { DeviceTable } from "../../api/device-table.ts";

export interface ArchivedStill {
  readonly takeId: string;
  readonly seat: Seat;
  readonly photo: Blob;
}

/** Bytes rather than a Blob, which Safari cannot always store. */
interface Row {
  readonly roomId: string;
  readonly takeId: string;
  readonly seat: Seat;
  readonly savedAt: number;
  readonly bytes: ArrayBuffer;
}

const TABLE = "stills";
const BY_AGE = "by-age";

const openTable = (): DeviceTable =>
  new DeviceTable({
    database: "side-by-side",
    table: TABLE,
    create: (database) => {
      const table = database.createObjectStore(TABLE, { keyPath: ["roomId", "takeId", "seat"] });
      table.createIndex(BY_AGE, "savedAt");
    },
  });

/**
 * Keeps one room's halves across a reload. If the browser cannot store them, every operation
 * quietly does nothing and the halves last as long as the page.
 */
export class StillArchive {
  readonly #roomId: string;
  readonly #table = openTable();

  constructor(roomId: string) {
    this.#roomId = roomId;
  }

  async load(): Promise<ArchivedStill[]> {
    const rows = await this.#table.run<Row[]>("readonly", (table) => table.getAll(this.#keys()));
    return (rows ?? []).map(({ takeId, seat, bytes }) => ({
      takeId,
      seat,
      photo: new Blob([bytes], { type: "image/jpeg" }),
    }));
  }

  async save({ takeId, seat, photo }: ArchivedStill): Promise<void> {
    const bytes = await photo.arrayBuffer();
    const row: Row = { roomId: this.#roomId, takeId, seat, savedAt: Date.now(), bytes };
    await this.#table.run("readwrite", (table) => table.put(row));
  }

  async deleteTake(takeId: string): Promise<void> {
    await this.#table.run("readwrite", (table) => table.delete(this.#keys(takeId)));
  }

  async deleteRoom(): Promise<void> {
    await this.#table.run("readwrite", (table) => table.delete(this.#keys()));
  }

  /** Clears what earlier rooms on this device left behind. */
  async deleteOlderThan(ageMs: number): Promise<void> {
    const keys = await this.#table.run<IDBValidKey[]>("readonly", (table) =>
      table.index(BY_AGE).getAllKeys(IDBKeyRange.upperBound(Date.now() - ageMs)),
    );
    for (const key of keys ?? []) await this.#table.run("readwrite", (table) => table.delete(key));
  }

  close(): void {
    this.#table.close();
  }

  /** Every key in the room, or in one of its takes. Arrays sort after all strings in IndexedDB. */
  #keys(...path: string[]): IDBKeyRange {
    const prefix = [this.#roomId, ...path];
    return IDBKeyRange.bound(prefix, [...prefix, []]);
  }
}
