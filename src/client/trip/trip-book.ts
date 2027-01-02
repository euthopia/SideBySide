import type { PhotoShape } from "@shared/booth/vocabulary.ts";
import { DeviceTable } from "../api/device-table.ts";
import { type Observable, Store } from "../booth/observable.ts";

/** One photo of the same pose, somewhere. */
export interface Stop {
  /** Goes up with every photo, so the order never depends on a clock. */
  readonly id: number;
  /** What the person calls it. It is never looked up. */
  readonly place: string;
  readonly photo: Blob;
  readonly shape: PhotoShape;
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
  /** Missing from trips begun before there was a choice, which are landscape. */
  readonly shape?: PhotoShape;
}

const TABLE = "stops";
const openTable = (): DeviceTable =>
  new DeviceTable({
    database: "side-by-side-trip",
    table: TABLE,
    create: (database) => database.createObjectStore(TABLE, { keyPath: "id" }),
  });

export interface TripBook extends Observable<Trip | null> {
  add(photo: Blob, shape: PhotoShape): Promise<void>;
  /** Another photo of the same place. */
  replace(id: number, photo: Blob): Promise<void>;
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
      const saved = (rows ?? []).map(({ id, place, bytes, shape = "landscape" }) => ({
        id,
        place,
        shape,
        photo: new Blob([bytes], { type: "image/jpeg" }),
      }));
      show(saved, rows !== null);
    });

  async function keep({ id, place, photo, shape }: Stop): Promise<void> {
    const row: Row = { id, place, shape, bytes: await photo.arrayBuffer() };
    const saved = await table.run("readwrite", (rows) => rows.put(row));
    if (saved === null) show(stops(), false);
  }

  async function change(id: number, next: Partial<Stop>): Promise<void> {
    const stop = stops().find((each) => each.id === id);
    if (!stop) return;
    const changed = { ...stop, ...next };
    show(stops().map((each) => (each.id === id ? changed : each)));
    await keep(changed);
  }

  return {
    get: store.get,
    subscribe: store.subscribe,
    async add(photo, shape) {
      await reading;
      if (stops().length >= STOPS_PER_TRIP) return;
      const stop: Stop = { id: (stops().at(-1)?.id ?? 0) + 1, place: "", photo, shape };
      show([...stops(), stop]);
      await keep(stop);
    },
    name: (id, place) => change(id, { place: place.slice(0, LONGEST_PLACE) }),
    replace: (id, photo) => change(id, { photo }),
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
