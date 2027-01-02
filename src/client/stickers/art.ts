import type { Character, LookId } from "../mascots/index.ts";
import { mascotPicture } from "../mascots/index.ts";

/** Everything there is to put on a picture, by the name a screen reader says. */
const PROPS = {
  picnic: "Gingham bow headband",
  kitten: "Kitten ears",
  cub: "Bear ears",
  "daisy-band": "Daisy headband",
  rose: "Rose headband",
  moonlight: "Moonlight headband",
  glasses: "Round glasses",
  clover: "Clover cap",
  denim: "Denim hat",
  lightning: "Lightning cap",
  headphones: "Headphones",
  velvet: "Velvet bow",
  "sailor-bow": "Sailor bow",
  cherries: "Cherries",
  peach: "Smiling heart",
  halo: "Winged heart",
  letter: "Love letter",
  camera: "Camera",
  cake: "Strawberry cake",
  daisy: "Daisy",
  bee: "Bee",
  dream: "Sleepy moon",
  shell: "Shell",
  slippers: "Ballet slippers",
} as const;

export type PropId = keyof typeof PROPS;
export type ArtId = PropId | `${Character}-${LookId}`;

const PICTURES = import.meta.glob<string>("../assets/stickers/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

export const PROP_IDS = Object.keys(PROPS) as PropId[];

const isProp = (art: ArtId): art is PropId => Object.hasOwn(PROPS, art);

export const artName = (art: ArtId): string =>
  isProp(art) ? PROPS[art] : art.startsWith("pip") ? "Pip" : "Fig";

export const artPicture = (art: ArtId): string =>
  isProp(art) ? (PICTURES[`../assets/stickers/${art}.webp`] ?? "") : mascotPicture(art);
