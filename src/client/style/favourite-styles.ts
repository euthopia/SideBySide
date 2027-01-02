import { FILM_IDS, FRAME_IDS } from "@shared/booth/vocabulary.ts";
import * as v from "valibot";
import { deviceStorage } from "../api/device-storage.ts";
import type { Style } from "../booth/contracts.ts";
import { Store } from "../booth/observable.ts";

const STORAGE_KEY = "side-by-side.favourite-styles";
/** A short row to choose from, not a library to look after. */
const KEPT = 12;

const stored = v.pipe(
  v.string(),
  v.parseJson(),
  v.array(v.object({ film: v.picklist(FILM_IDS), frame: v.picklist(FRAME_IDS) })),
);

const load = (): readonly Style[] => {
  const saved = v.safeParse(stored, deviceStorage.read(STORAGE_KEY));
  return saved.success ? saved.output : [];
};

export const isSameStyle = (a: Style, b: Style): boolean =>
  a.film === b.film && a.frame === b.frame;

const store = new Store<readonly Style[]>(load());

/** Combinations somebody liked enough to keep, newest first. They stay on this device. */
export const favouriteStyles = {
  get: store.get,
  subscribe: store.subscribe,
  toggle(style: Style): void {
    const others = load().filter((kept) => !isSameStyle(kept, style));
    const wasKept = others.length < load().length;
    store.set(wasKept ? others : [style, ...others].slice(0, KEPT));
    deviceStorage.write(STORAGE_KEY, JSON.stringify(store.get()));
  },
};
