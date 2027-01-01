import * as v from "valibot";
import { deviceStorage } from "../api/device-storage.ts";
import { ApiError } from "../api/http.ts";

/** Everything needed to reach something two people share: where it is, who is asking, how to read it. */
export interface Access {
  readonly id: string;
  /** Tells the server who is asking. */
  readonly key: string;
  /** Opens what the server holds. Never sent to it. */
  readonly secret: string;
}

/** Both secrets go after the #, which browsers never send to any server. */
export const linkTo = (place: "heart" | "days", { id, key, secret }: Access): string =>
  `${window.location.origin}/${place}/${id}#${key}.${secret}`;

export function accessFromLink(id: string, hash: string): Access | null {
  const [, key, secret] = hash.match(/^#([\w-]{43})\.([\w-]{43})$/) ?? [];
  return key && secret ? { id, key, secret } : null;
}

export const asHolder = ({ key }: Access) => ({ authorization: `Bearer ${key}` });

/** The server answered, and the answer was no. Asking again would change nothing. */
export const isTurnedAway = (error: unknown): boolean =>
  error instanceof ApiError && [401, 403, 404, 409].includes(error.status);

export interface SavedList<T extends Access> {
  all(): readonly T[];
  find(id: string): T | null;
  /** Adds it, or replaces the one with the same id. The newest comes first. */
  save(item: T): void;
  forget(id: string): void;
}

/** A small list kept on this device, so coming back needs no link. */
export function savedList<T extends Access>(
  storageKey: string,
  schema: v.GenericSchema<unknown, T>,
): SavedList<T> {
  const stored = v.pipe(v.string(), v.parseJson(), v.array(schema));
  const write = (items: readonly T[]) => deviceStorage.write(storageKey, JSON.stringify(items));
  const list: SavedList<T> = {
    all: () => {
      const saved = v.safeParse(stored, deviceStorage.read(storageKey));
      return saved.success ? saved.output : [];
    },
    find: (id) => list.all().find((item) => item.id === id) ?? null,
    save: (item) => write([item, ...list.all().filter(({ id }) => id !== item.id)]),
    forget: (id) => write(list.all().filter((item) => item.id !== id)),
  };
  return list;
}

/**
 * Finds someone's way in: the place this device already has, or else the link they opened. Null when
 * neither leads anywhere.
 */
export async function locate<T extends Access, View>(
  candidates: readonly (T | Access | null)[],
  view: (access: Access) => Promise<View>,
): Promise<{ readonly access: Access; readonly view: View } | null> {
  for (const access of candidates) {
    if (!access) continue;
    try {
      return { access, view: await view(access) };
    } catch (error) {
      if (!isTurnedAway(error)) throw error;
    }
  }
  return null;
}
