import { DeviceTable } from "../api/device-table.ts";
import { type Observable, Store } from "../booth/observable.ts";

/** One photo of the same pose, somewhere. */
export interface Stop {
  /** Goes up with every photo, so the order never depends on a clock. */
  readonly id: number;
  /** What the person calls it. It is never looked up. */
  readonly place: string;
  readonly photo: Blob;
}

export interface Trip {
  readonly stops: readonly Stop[];
  /** False when this browser won't keep them, and they last as long as the page. */
  readonly isKept: boolean;
}

/** As many as fit on a strip. */
export const STOPS_PER_TRIP = 4;
export const LONGEST_PLACE = 24;

/** Bytes rather than a Blob, which Safari cannot always store. */
interface Row {
  readonly id: number;
  readonly place: string;
  readonly bytes: ArrayBuffer;
}

const TABLE = "stops";
const openTable = (): DeviceTable =>
  new DeviceTable({
    database: "side-by-side-trip",
    table: TABLE,
    create: (database) => database.createObjectStore(TABLE, { keyPath: "id" }),
  });

export interface TripBook extends Observable<Trip | null> {
  add(photo: Blob): Promise<void>;
  name(id: number, place: string): Promise<void>;
  remove(id: number): Promise<void>;
  /** Forgets every photo, for the next trip. */
  clear(): Promise<void>;
}

/** The trip on this device. Null until it has been read. Nothing in it is ever uploaded. */
export function openTripBook(): TripBook {
  const table = openTable();
  const store = new Store<Trip | null>(null);
  const stops = () => store.get()?.stops ?? [];
  const show = (next: readonly Stop[], isKept = store.get()?.isKept ?? true) =>
    store.set({ stops: next, isKept });

  const reading = table
    .run<Row[]>("readonly", (rows) => rows.getAll())
    .then((rows) => {
      const saved = (rows ?? []).map(({ id, place, bytes }) => ({
        id,
        place,
        photo: new Blob([bytes], { type: "image/jpeg" }),
      }));
      show(saved, rows !== null);
    });

  async function keep({ id, place, photo }: Stop): Promise<void> {
    const row: Row = { id, place, bytes: await photo.arrayBuffer() };
    const saved = await table.run("readwrite", (rows) => rows.put(row));
    if (saved === null) show(stops(), false);
  }

  return {
    get: store.get,
    subscribe: store.subscribe,
    async add(photo) {
      await reading;
      if (stops().length >= STOPS_PER_TRIP) return;
      const stop: Stop = { id: (stops().at(-1)?.id ?? 0) + 1, place: "", photo };
      show([...stops(), stop]);
      await keep(stop);
    },
    async name(id, place) {
      const stop = stops().find((each) => each.id === id);
      if (!stop || stop.place === place) return;
      const named = { ...stop, place: place.slice(0, LONGEST_PLACE) };
      show(stops().map((each) => (each.id === id ? named : each)));
      await keep(named);
    },
    async remove(id) {
      show(stops().filter((each) => each.id !== id));
      await table.run("readwrite", (rows) => rows.delete(id));
    },
    async clear() {
      show([]);
      await table.run("readwrite", (rows) => rows.clear());
    },
  };
}

/** Names for the bottom of a strip, which has room for two. */
export function placesOn(stops: readonly Stop[]): string[] {
  const names = [...new Set(stops.map(({ place }) => place.trim()).filter(Boolean))];
  const [first, last] = [names.at(0), names.at(-1)];
  return names.length <= 2 || !first || !last ? names : [`${first} to ${last}`];
}
