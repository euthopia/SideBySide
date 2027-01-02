import { useEffect, useState } from "react";
import { canFilmReveal } from "../../../strip/index.ts";
import { useIsOn } from "../../../switches/index.ts";
import { revealFile } from "../hooks/useKeepsake.ts";
import { useReducedMotion } from "../hooks/useMediaQuery.ts";
import { ExtraKeepsake } from "./ExtraKeepsake.tsx";
import type { KeepsakeOfferProps } from "./GifKeepsake.tsx";

/** Two rooms becoming one strip in eight seconds, offered where the browser can write a video. */
export function RevealKeepsake({ prints, onSave, sharing }: KeepsakeOfferProps) {
  const isOn = useIsOn("reveal");
  const isPossible = useCanFilm();
  const reducedMotion = useReducedMotion();
  if (!isOn || !isPossible) return null;
  return (
    <ExtraKeepsake
      noun="video"
      made={prints.reveal}
      preview={(url) => (
        <video
          // A point just after the start, so iPhones show a picture before it plays.
          src={`${url}#t=0.6`}
          aria-label="Your two halves coming together into the finished strip"
          autoPlay={!reducedMotion}
          controls
          loop
          muted
          playsInline
        />
      )}
      asFile={revealFile}
      onRequest={() => prints.request("reveal")}
      onSave={onSave}
      sharing={sharing}
    />
  );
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
