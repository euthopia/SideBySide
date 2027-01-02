import { type ArtId, artPicture } from "./art.ts";

const THROWN: readonly ArtId[] = ["cherries", "peach", "daisy", "halo", "sailor-bow", "bee"];
const COUNT = 18;

/** Throws a handful of stickers in the air, once. They are gone again in two seconds. */
export function celebrate(): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { innerWidth: width, innerHeight: height } = window;
  for (let index = 0; index < COUNT; index += 1) {
    const sticker = new Image();
    sticker.src = artPicture(THROWN[index % THROWN.length] ?? "cherries");
    sticker.alt = "";
    const size = 32 + Math.random() * 36;
    Object.assign(sticker.style, {
      position: "fixed",
      zIndex: "8",
      left: `${width / 2 - size / 2}px`,
      top: `${height}px`,
      width: `${size}px`,
      pointerEvents: "none",
    });
    document.body.append(sticker);
    const across = (Math.random() - 0.5) * Math.min(width, 900);
    const up = -height * (0.55 + Math.random() * 0.35);
    const spin = (Math.random() - 0.5) * 540;
    const flight = sticker.animate(
      [
        { transform: "none", easing: "cubic-bezier(0.1, 0.7, 0.3, 1)" },
        {
          offset: 0.45,
          transform: `translate(${across * 0.7}px, ${up}px) rotate(${spin * 0.6}deg)`,
          easing: "cubic-bezier(0.6, 0, 0.9, 0.4)",
        },
        { transform: `translate(${across}px, ${size}px) rotate(${spin}deg)` },
      ],
      { duration: 1_700 + Math.random() * 700, delay: Math.random() * 180, fill: "both" },
    );
    flight.onfinish = () => sticker.remove();
  }
}
