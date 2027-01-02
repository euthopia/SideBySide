import { useEffect, useState } from "react";
import { canFilmReveal } from "../../../strip/index.ts";
import { useIsOn } from "../../../switches/index.ts";
import type { PrintFormat } from "./useKeepsake.ts";

interface FormatsOptions {
  /** Six photos come one way only, two by three. */
  readonly shapes?: boolean;
  /** Two rooms becoming one strip, so it takes two people. */
  readonly film?: boolean;
  /** The front of a magazine is about one person. */
  readonly cover?: boolean;
}

/** The ways this browser can keep this print. */
export function useFormats({
  shapes = true,
  film = false,
  cover = false,
}: FormatsOptions): readonly PrintFormat[] {
  const hasGif = useIsOn("gif");
  const hasFilm = useIsOn("reveal");
  const canFilm = useCanFilm();
  return [
    "strip",
    ...(shapes ? (["sheet", "square"] as const) : []),
    ...(cover ? (["cover"] as const) : []),
    ...(hasGif ? (["gif"] as const) : []),
    ...(film && hasFilm && canFilm ? (["reveal"] as const) : []),
  ];
}

function useCanFilm(): boolean {
  const [isPossible, setPossible] = useState(false);
  useEffect(() => {
    let left = false;
    void canFilmReveal().then((possible) => {
      if (!left) setPossible(possible);
    });
    return () => {
      left = true;
    };
  }, []);
  return isPossible;
}
