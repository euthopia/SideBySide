import type { Seat } from "@shared/booth/vocabulary.ts";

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

const DATABASE = "side-by-side";
const TABLE = "stills";
const BY_AGE = "by-age";
/** Some browsers leave IndexedDB requests unanswered; a session must not wait for them. */
const GIVE_UP_AFTER_MS = 2000;

/**
 * Keeps one room's halves across a reload. If the browser cannot store them, every operation
 * quietly does nothing and the halves last as long as the page.
 */
export class StillArchive {
  readonly #roomId: string;
  #database: Promise<IDBDatabase> | null = null;
  #isUsable = typeof indexedDB !== "undefined";

  constructor(roomId: string) {
    this.#roomId = roomId;
  }

  async load(): Promise<ArchivedStill[]> {
    const rows = await this.#run<Row[]>("readonly", (table) => table.getAll(this.#keys()));
    return (rows ?? []).map(({ takeId, seat, bytes }) => ({
      takeId,
      seat,
      photo: new Blob([bytes], { type: "image/jpeg" }),
    }));
  }

  async save({ takeId, seat, photo }: ArchivedStill): Promise<void> {
    const bytes = await photo.arrayBuffer();
    const row: Row = { roomId: this.#roomId, takeId, seat, savedAt: Date.now(), bytes };
    await this.#run("readwrite", (table) => table.put(row));
  }

  async deleteTake(takeId: string): Promise<void> {
    await this.#run("readwrite", (table) => table.delete(this.#keys(takeId)));
  }

  async deleteRoom(): Promise<void> {
    await this.#run("readwrite", (table) => table.delete(this.#keys()));
  }

  /** Clears what earlier rooms on this device left behind. */
  async deleteOlderThan(ageMs: number): Promise<void> {
    const keys = await this.#run<IDBValidKey[]>("readonly", (table) =>
      table.index(BY_AGE).getAllKeys(IDBKeyRange.upperBound(Date.now() - ageMs)),
    );
    for (const key of keys ?? []) await this.#run("readwrite", (table) => table.delete(key));
  }

  close(): void {
    const closing = this.#database;
    this.#database = null;
    this.#isUsable = false;
    closing?.then((database) => database.close()).catch(() => undefined);
  }

  /** Every key in the room, or in one of its takes. Arrays sort after all strings in IndexedDB. */
  #keys(...path: string[]): IDBKeyRange {
    const prefix = [this.#roomId, ...path];
    return IDBKeyRange.bound(prefix, [...prefix, []]);
  }

  /** Resolves with the result once it is durable, or null if storage is unavailable. */
  async #run<T>(
    mode: IDBTransactionMode,
    operation: (table: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T | null> {
    if (!this.#isUsable) return null;
    try {
      this.#database ??= openDatabase();
      const database = await withinTime(this.#database);
      return await withinTime(transact(database, mode, operation));
    } catch {
      this.#isUsable = false;
      return null;
    }
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      const table = request.result.createObjectStore(TABLE, {
        keyPath: ["roomId", "takeId", "seat"],
      });
      table.createIndex(BY_AGE, "savedAt");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transact<T>(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  operation: (table: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(TABLE, mode);
    const request = operation(transaction.objectStore(TABLE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function withinTime<T>(work: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("IndexedDB did not answer")), GIVE_UP_AFTER_MS);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}
