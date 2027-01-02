import { FILM_IDS, FRAME_IDS } from "@shared/booth/vocabulary.ts";
import * as v from "valibot";
import { deviceStorage } from "../api/device-storage.ts";
import type { Style } from "../booth/contracts.ts";

const STORAGE_KEY = "side-by-side.style";

const styleSchema = v.object({ film: v.picklist(FILM_IDS), frame: v.picklist(FRAME_IDS) });
const storedStyle = v.pipe(v.string(), v.parseJson(), styleSchema);

/** The style somebody picked before taking any photos. Their next strip starts from it. */
export const chosenStyle = {
  get(): Style | null {
    const style = v.safeParse(storedStyle, deviceStorage.read(STORAGE_KEY));
    return style.success ? style.output : null;
  },
  set(style: Style): void {
    deviceStorage.write(STORAGE_KEY, JSON.stringify(style));
  },
};

/** Opens a style and nothing else: no photo, name or booth is in the address. */
export const linkToStyle = ({ film, frame }: Style): string =>
  `${window.location.origin}/style/${film}/${frame}`;

/** From an address anyone can type, so anything unknown is no style at all. */
export function styleFrom(film: string, frame: string): Style | null {
  const style = v.safeParse(styleSchema, { film, frame });
  return style.success ? style.output : null;
}
