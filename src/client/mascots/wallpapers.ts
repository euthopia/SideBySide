import type { LookId } from "./looks.ts";
import type { Character } from "./wardrobe.ts";

/** Made in pairs, so the two phones match even when the two people are not in the same place. */
const WALLPAPERS = import.meta.glob<string>("../assets/wallpapers/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

export const wallpaperFor = (who: Character, look: LookId): string =>
  WALLPAPERS[`../assets/wallpapers/${who}-${look}.webp`] ?? "";
