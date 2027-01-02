import { FILM_IDS, FRAME_IDS } from "@shared/booth/vocabulary.ts";
import type { Style } from "../../booth/contracts.ts";

/** Another look altogether: a shuffle that changes only half of it feels broken. */
export function shuffledStyle(now: Style, withFilms: boolean, random = Math.random): Style {
  const other = <T>(all: readonly T[], current: T): T => {
    const rest = all.filter((one) => one !== current);
    return rest[Math.floor(random() * rest.length)] ?? current;
  };
  return {
    film: withFilms ? other(FILM_IDS, now.film) : now.film,
    frame: other(FRAME_IDS, now.frame),
  };
}
