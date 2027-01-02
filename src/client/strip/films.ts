import type { FilmId } from "@shared/booth/vocabulary.ts";

/** Output levels for input 0, 64, 128, 192 and 255. Everything between is a smooth line through them. */
export type Curve = readonly [number, number, number, number, number];

/** How a film sees light. Written as data, so a new one is a few numbers and a name. */
export interface Film {
  readonly name: string;
  /** A short line for the chooser and for screen readers. */
  readonly character: string;
  readonly curves: { readonly red: Curve; readonly green: Curve; readonly blue: Curve };
  /** 1 keeps colour as it is, 0 takes it all away. */
  readonly saturation: number;
  readonly grain: number;
  /** Light that spills out of the highlights, 0 to 1. */
  readonly bloom: number;
  /** How much darker the corners are, 0 to 1. */
  readonly falloff: number;
}

/**
 * Our own films, and "original", which is the gentle print every strip had before them. The last seven
 * are the Studio kit's grades, already mixed two thirds to one with the photo as it was.
 */
export const FILMS: Readonly<Record<Exclude<FilmId, "original">, Film>> = {
  "cherry-flash": {
    name: "Cherry Flash 01",
    character: "Direct flash, rich reds and deep shadows",
    curves: {
      red: [10, 64, 144, 218, 254],
      green: [4, 50, 124, 200, 248],
      blue: [12, 54, 122, 192, 240],
    },
    saturation: 1.16,
    grain: 5.5,
    bloom: 0.06,
    falloff: 0.42,
  },
  "milk-tea": {
    name: "Milk Tea 02",
    character: "Creamy highlights and warm beige",
    curves: {
      red: [30, 80, 146, 210, 250],
      green: [25, 73, 137, 201, 243],
      blue: [21, 64, 122, 184, 226],
    },
    saturation: 0.84,
    grain: 4,
    bloom: 0.14,
    falloff: 0,
  },
  "seoul-diary": {
    name: "Seoul Diary 03",
    character: "Clean whites, a little pink and a soft glow",
    curves: {
      red: [20, 78, 150, 217, 255],
      green: [15, 69, 139, 208, 251],
      blue: [22, 75, 145, 213, 253],
    },
    saturation: 0.92,
    grain: 2.5,
    bloom: 0.2,
    falloff: 0,
  },
  "tokyo-2004": {
    name: "Tokyo 2004",
    character: "Cool shadows from an old pocket camera",
    curves: {
      red: [10, 58, 125, 198, 252],
      green: [16, 66, 132, 201, 251],
      blue: [34, 84, 142, 200, 244],
    },
    saturation: 1.04,
    grain: 7,
    bloom: 0.04,
    falloff: 0.18,
  },
  "silver-kiss": {
    name: "Silver Kiss 05",
    character: "Black and white with luminous skin",
    curves: {
      red: [12, 58, 132, 210, 252],
      green: [12, 57, 131, 208, 250],
      blue: [14, 57, 129, 204, 244],
    },
    saturation: 0,
    grain: 8.5,
    bloom: 0.16,
    falloff: 0.2,
  },
  picnic: {
    name: "Picnic 06",
    character: "Faded greens and warm afternoon sun",
    curves: {
      red: [28, 80, 143, 205, 246],
      green: [31, 79, 138, 197, 238],
      blue: [26, 65, 118, 174, 214],
    },
    saturation: 0.82,
    grain: 6,
    bloom: 0.06,
    falloff: 0.1,
  },
  "seoul-milk": {
    name: "Seoul Milk",
    character: "Milky highlights and quiet colour",
    curves: {
      red: [20, 79, 138, 197, 255],
      green: [19, 78, 137, 196, 254],
      blue: [21, 79, 137, 195, 252],
    },
    saturation: 0.94,
    grain: 2.5,
    bloom: 0.14,
    falloff: 0,
  },
  "strawberry-diary": {
    name: "Strawberry Diary",
    character: "Pink in the shadows, like a page from a diary",
    curves: {
      red: [18, 78, 139, 200, 255],
      green: [8, 69, 130, 191, 251],
      blue: [12, 73, 134, 196, 255],
    },
    saturation: 1.02,
    grain: 3.5,
    bloom: 0.1,
    falloff: 0,
  },
  "midnight-club": {
    name: "Midnight Club",
    character: "Deep contrast with blue and magenta shadows",
    curves: {
      red: [0, 49, 125, 201, 255],
      green: [0, 52, 123, 195, 255],
      blue: [0, 60, 132, 203, 255],
    },
    saturation: 1.07,
    grain: 7,
    bloom: 0.1,
    falloff: 0.3,
  },
  "butter-film": {
    name: "Butter Film",
    character: "Butter yellow light and soft colour",
    curves: {
      red: [9, 73, 136, 200, 255],
      green: [7, 70, 134, 197, 255],
      blue: [3, 64, 125, 186, 247],
    },
    saturation: 0.94,
    grain: 5,
    bloom: 0.06,
    falloff: 0.06,
  },
  "rainy-taipei": {
    name: "Rainy Taipei",
    character: "Cool, misty greens after the rain",
    curves: {
      red: [4, 65, 126, 187, 248],
      green: [13, 73, 133, 192, 251],
      blue: [15, 74, 134, 194, 253],
    },
    saturation: 0.82,
    grain: 5.5,
    bloom: 0.1,
    falloff: 0.08,
  },
  "summer-1998": {
    name: "Summer 1998",
    character: "Bright colour and golden highlights",
    curves: {
      red: [0, 67, 135, 203, 255],
      green: [7, 71, 135, 200, 255],
      blue: [5, 67, 129, 191, 252],
    },
    saturation: 1.09,
    grain: 6,
    bloom: 0.05,
    falloff: 0.12,
  },
  "angel-bloom": {
    name: "Angel Bloom",
    character: "Pale, hazy and glowing",
    curves: {
      red: [29, 86, 143, 199, 255],
      green: [27, 84, 141, 197, 253],
      blue: [34, 89, 145, 200, 255],
    },
    saturation: 0.88,
    grain: 2,
    bloom: 0.3,
    falloff: 0,
  },
};

export interface FilmDetails {
  readonly name: string;
  readonly character: string;
}

export const filmDetails = (film: FilmId): FilmDetails =>
  film === "original"
    ? { name: "Original", character: "Just as you were, with a touch of warmth" }
    : FILMS[film];
