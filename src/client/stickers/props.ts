/** Everything there is to put on a picture, by the name a screen reader says. */
export const PROPS = {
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
const PICTURES = import.meta.glob<string>("../assets/stickers/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

export const PROP_IDS = Object.keys(PROPS) as PropId[];

/** On its own here, so a page can show one without bringing the sticker table along. */
export const propPicture = (id: PropId): string => PICTURES[`../assets/stickers/${id}.webp`] ?? "";
