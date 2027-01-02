/** Some browsers leave IndexedDB requests unanswered; nobody should have to wait for them. */
const GIVE_UP_AFTER_MS = 2000;

interface TableDescription {
  readonly database: string;
  readonly table: string;
  /** Runs once, in a browser that has never had it. */
  readonly create: (database: IDBDatabase) => void;
}

/**
 * One table of photos in this browser. If the browser cannot store them, every operation quietly
 * does nothing and answers null.
 */
export class DeviceTable {
  readonly #description: TableDescription;
  #database: Promise<IDBDatabase> | null = null;
  #isUsable = true;

  constructor(description: TableDescription) {
    this.#description = description;
  }

  /** Resolves with the result once it is durable, or null if storage is unavailable. */
  async run<T>(
    mode: IDBTransactionMode,
    operation: (table: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T | null> {
    if (!this.#isUsable) return null;
    try {
      this.#database ??= openDatabase(this.#description);
      const database = await withinTime(this.#database);
      return await withinTime(transact(database, this.#description.table, mode, operation));
    } catch {
      this.#isUsable = false;
      return null;
    }
  }

  close(): void {
    const closing = this.#database;
    this.#database = null;
    this.#isUsable = false;
    closing?.then((database) => database.close()).catch(() => undefined);
  }
}

function openDatabase({ database, create }: TableDescription): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    // Merely naming it throws where somebody has blocked all storage, which counts as a no.
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => create(request.result);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transact<T>(
  database: IDBDatabase,
  table: string,
  mode: IDBTransactionMode,
  operation: (table: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(table, mode);
    const request = operation(transaction.objectStore(table));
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
