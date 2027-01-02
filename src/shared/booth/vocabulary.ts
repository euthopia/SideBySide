/** The words the whole product shares. See CONTEXT.md for what each one means. */

export const SHOTS_PER_STRIP = 4;
/** One phone can take six, which print two by three. Two phones always take four. */
export const SOLO_SHOTS = [4, 6] as const;
export type SoloShots = (typeof SOLO_SHOTS)[number];
export const RETAKES_PER_SLOT = 3;

export const SEATS = ["host", "guest"] as const;
export type Seat = (typeof SEATS)[number];

export const partnerOf = (seat: Seat): Seat => (seat === "host" ? "guest" : "host");

export const COUNTDOWN_SECONDS = [3, 5, 10] as const;
export type CountdownSeconds = (typeof COUNTDOWN_SECONDS)[number];

/** One photo of each, for one person on one phone. "nostalgic" poses are the unposed ones. */
export const SIDES = ["sweet", "cool", "chaotic", "nostalgic"] as const satisfies readonly Mood[];
/** One phone can also be asked for four sides of the same person. */
export type SoloMood = Mood | "four-sides";

/** How many are in the photos, as far as a dare cares. */
export const COMPANIES = ["one", "two", "crowd"] as const;
export type Company = (typeof COMPANIES)[number];

/**
 * "step" stops after every photo until people say they are ready. "auto" goes on by itself, with a
 * moment to look at each photo.
 */
export const PACES = ["step", "auto"] as const;
export type Pace = (typeof PACES)[number];

/** Time to get into the pose before the numbers start. */
export const PREPARE_MS = 3_000;
/** How long "auto" shows a photo before it goes on. */
export const LOOK_MS = 3_000;
/** With two phones, which first have to send each other their halves. */
export const LOOK_TOGETHER_MS = 5_000;

export const MOODS = ["sweet", "chaotic", "cool", "nostalgic", "surprise"] as const;
export type Mood = (typeof MOODS)[number];

export const FRAME_IDS = [
  "ivory-classic",
  "cherry-crush",
  "sunday-morning",
  "midnight-flash",
  "red-thread",
  "side-by-side",
  "picnic-club",
  "field-day",
  "salt-air",
  "love-letter",
  "buttercup",
  "bedtime-club",
  "rose-ballet",
  "stardust",
  "honey-bee",
  "blue-hour",
  "fast-friends",
  "oxford-lane",
  "comic-strip",
  "high-score",
  "disco-nap",
  "zebra-crossing",
] as const;
export type FrameId = (typeof FRAME_IDS)[number];

/** How the photos are developed. "original" is the booth's own gentle print, as it has always been. */
export const FILM_IDS = [
  "original",
  "cherry-flash",
  "milk-tea",
  "seoul-diary",
  "tokyo-2004",
  "silver-kiss",
  "picnic",
  "seoul-milk",
  "strawberry-diary",
  "midnight-club",
  "butter-film",
  "rainy-taipei",
  "summer-1998",
  "angel-bloom",
] as const;
export type FilmId = (typeof FILM_IDS)[number];

/** How much of a film goes on. "full" is how every strip was developed before there was a choice. */
export const FILM_STRENGTHS = ["light", "medium", "full"] as const;
export type FilmStrength = (typeof FILM_STRENGTHS)[number];

export const INVITE_CARD_IDS = [
  "classic",
  "romantic",
  "friendship",
  "long-distance",
  "playful",
] as const;
export type InviteCardId = (typeof INVITE_CARD_IDS)[number];

/** What both people must separately agree to before the product offers to share it. */
export const SHARE_MEDIA = ["strip", "gif", "reveal"] as const;
export type ShareMedium = (typeof SHARE_MEDIA)[number];

/**
 * One person's half of a frame, portrait. Both the viewfinder crop and the transferred still use
 * this ratio, so what someone sees in the preview is exactly what is printed.
 */
export const HALF_ASPECT = 2 / 3;
/** A full frame is two halves side by side. */
export const FRAME_ASPECT = HALF_ASPECT * 2;

/** Width over height of a photo. Only one phone can choose: half of a portrait would be too thin to stand in. */
export const SHAPE_ASPECT = { landscape: FRAME_ASPECT, portrait: 3 / 4 } as const;
export type PhotoShape = keyof typeof SHAPE_ASPECT;
