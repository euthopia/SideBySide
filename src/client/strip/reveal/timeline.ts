export const REVEAL_SECONDS = 8;
export const FRAMES_PER_SECOND = 30;

const WORDS_IN = 0.5;
const LEAN_IN = 1.7;
/** The halves touch here, and the first flash goes off. */
export const TOUCH = 2.5;
/**
 * All the photos share this, however many there are. Six make under two flashes a second, which is
 * well inside the limit for people sensitive to flashing.
 */
const SHOOTING = 3.2;
const FLASH = 0.35;
const PRINT = TOUCH + SHOOTING;
const PRINTED = PRINT + 1.2;

/** One moment of the film. Every number but `photo` runs from 0 to 1. */
export interface Scene {
  /** 1 while the two rooms are apart, 0 once the halves touch. */
  readonly apart: number;
  /** How readable the cities and the distance are. */
  readonly words: number;
  /** Which of the strip's photos is showing. */
  readonly photo: number;
  readonly flash: number;
  /** How far the finished strip has come out. */
  readonly strip: number;
}

export function sceneAt(seconds: number, shots: number): Scene {
  const shotEvery = SHOOTING / shots;
  const shot = Math.floor((seconds - TOUCH) / shotEvery);
  const photo = Math.min(Math.max(shot, 0), shots - 1);
  const sinceShutter = seconds - (TOUCH + photo * shotEvery);
  return {
    // Slow to start and quick at the end, like two people who can't wait.
    apart: 1 - progress(seconds, LEAN_IN, TOUCH) ** 3,
    words: progress(seconds, 0, WORDS_IN) * (1 - progress(seconds, LEAN_IN, TOUCH)),
    photo,
    flash: sinceShutter < 0 ? 0 : 1 - progress(sinceShutter, 0, FLASH),
    strip: 1 - (1 - progress(seconds, PRINT, PRINTED)) ** 3,
  };
}

const progress = (at: number, from: number, to: number): number =>
  Math.min(Math.max((at - from) / (to - from), 0), 1);
