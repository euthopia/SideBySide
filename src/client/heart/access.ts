import * as v from "valibot";
import { deviceStorage } from "../api/device-storage.ts";

/** Everything needed to reach one heart: where it is, who is asking, and how to read it. */
export interface HeartAccess {
  readonly heartId: string;
  /** Tells the server who is asking. */
  readonly key: string;
  /** Opens the packets. Never sent to the server. */
  readonly secret: string;
}

export interface SavedHeart extends HeartAccess {
  readonly expiresAt: number;
  /** Kept by the person who started it, so they can send the same link again. */
  readonly claimKey?: string;
}

/** Both secrets go after the #, which browsers never send to any server. */
export const heartLink = ({ heartId, key, secret }: HeartAccess): string =>
  `${window.location.origin}/heart/${heartId}#${key}.${secret}`;

export function accessFromLink(heartId: string, hash: string): HeartAccess | null {
  const [, key, secret] = hash.match(/^#([\w-]{43})\.([\w-]{43})$/) ?? [];
  return key && secret ? { heartId, key, secret } : null;
}

const STORAGE_KEY = "side-by-side.hearts";
const savedSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.array(
    v.object({
      heartId: v.string(),
      key: v.string(),
      secret: v.string(),
      expiresAt: v.number(),
      claimKey: v.exactOptional(v.string()),
    }),
  ),
);

/** Hearts this device has a part in, so coming back needs no link. */
export const savedHearts = {
  all(): readonly SavedHeart[] {
    const saved = v.safeParse(savedSchema, deviceStorage.read(STORAGE_KEY));
    return saved.success ? saved.output.filter(({ expiresAt }) => expiresAt > Date.now()) : [];
  },
  find: (heartId: string): SavedHeart | null =>
    savedHearts.all().find((heart) => heart.heartId === heartId) ?? null,
  save(heart: SavedHeart): void {
    const others = savedHearts.all().filter(({ heartId }) => heartId !== heart.heartId);
    deviceStorage.write(STORAGE_KEY, JSON.stringify([heart, ...others]));
  },
  /** Nothing is left to come back for. The place is kept, so an old link can still explain itself. */
  settle(heartId: string): void {
    const heart = savedHearts.find(heartId);
    if (!heart) return;
    const { claimKey: _, ...settled } = heart;
    savedHearts.save(settled);
  },
  /** Ones this person started and has not collected yet. */
  waiting: (): readonly SavedHeart[] => savedHearts.all().filter(({ claimKey }) => claimKey),
  forget(heartId: string): void {
    const others = savedHearts.all().filter((heart) => heart.heartId !== heartId);
    deviceStorage.write(STORAGE_KEY, JSON.stringify(others));
  },
};
