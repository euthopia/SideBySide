import * as v from "valibot";
import { deviceStorage } from "../api/device-storage.ts";
import { Store } from "../booth/observable.ts";
import { earnedBy, isLook, type LookId } from "./looks.ts";
import type { PackedWardrobe } from "./wardrobe-link.ts";

/** Pip is the rabbit and Fig is the bear. They turn up to wait and to celebrate, never in a photo unasked. */
export type Character = "pip" | "fig";

export interface Wardrobe {
  /** Everything finished on this device. Deleting a photo or ending a pair never lowers it. */
  readonly pictures: number;
  /** Once earned, always theirs, even if the milestones change one day. */
  readonly earned: readonly LookId[];
  readonly wearing: Readonly<Record<Character, LookId>>;
  /** The latest pictures counted, so opening one again doesn't count it twice. */
  readonly counted: readonly string[];
}

const STORAGE_KEY = "side-by-side.wardrobe";
/** Far more than anyone could still have open. */
const REMEMBERED = 60;

const look = v.pipe(
  v.string(),
  v.transform((id): LookId => (isLook(id) ? id : "studio")),
);
const schema = v.object({
  pictures: v.number(),
  earned: v.array(look),
  wearing: v.object({ pip: look, fig: look }),
  counted: v.array(v.string()),
});

const FRESH: Wardrobe = {
  pictures: 0,
  earned: earnedBy(0),
  wearing: { pip: "studio", fig: "studio" },
  counted: [],
};

function load(): Wardrobe {
  const saved = v.safeParse(
    v.pipe(v.string(), v.parseJson(), schema),
    deviceStorage.read(STORAGE_KEY),
  );
  if (!saved.success) return FRESH;
  // A union, so a newer app can add looks and never take one away.
  const earned = [...new Set([...saved.output.earned, ...earnedBy(saved.output.pictures)])];
  return { ...saved.output, earned };
}

const store = new Store<Wardrobe>(load());

function change(next: (wardrobe: Wardrobe) => Wardrobe): void {
  // Read again first: another tab may have earned something since this one opened.
  store.update(() => next(load()));
  deviceStorage.write(STORAGE_KEY, JSON.stringify(store.get()));
}

export const wardrobe = {
  get: store.get,
  subscribe: store.subscribe,

  /** Puts a look on one of them. They can wear the same one. */
  wear(who: Character, id: LookId): void {
    change((now) =>
      now.earned.includes(id) ? { ...now, wearing: { ...now.wearing, [who]: id } } : now,
    );
  },

  /** Adds what somebody had in another browser. It can only ever add, so nothing here is lost. */
  bringBack({ pictures, earned, wearing }: PackedWardrobe): void {
    change((now) => {
      const most = Math.max(now.pictures, pictures);
      const all = [...new Set([...now.earned, ...earned, ...earnedBy(most)])];
      const isFresh = now.pictures === 0;
      return {
        ...now,
        pictures: most,
        earned: all,
        wearing: isFresh
          ? {
              pip: all.includes(wearing.pip) ? wearing.pip : "studio",
              fig: all.includes(wearing.fig) ? wearing.fig : "studio",
            }
          : now.wearing,
      };
    });
  },

  /** Counts a finished picture once, and says which looks it earned. */
  countPicture(id: string): readonly LookId[] {
    const before = load();
    if (before.counted.includes(id)) return [];
    change((now) => {
      const pictures = now.pictures + 1;
      return {
        ...now,
        pictures,
        earned: [...new Set([...now.earned, ...earnedBy(pictures)])],
        counted: [...now.counted, id].slice(-REMEMBERED),
      };
    });
    return store.get().earned.filter((look) => !before.earned.includes(look));
  },
};
