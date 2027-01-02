import { isLook, type LookId } from "./looks.ts";
import type { Wardrobe } from "./wardrobe.ts";

/** What can be carried to another browser. Not which pictures were counted, which is nobody's business. */
export type PackedWardrobe = Pick<Wardrobe, "pictures" | "earned" | "wearing">;

const MARK = "looks";
/** Nobody has finished more, and a made-up link can't say so. */
const MOST_PICTURES = 9_999;

/** Everything after the "#" stays in the browser, so our server never sees it. */
export function linkToWardrobe({ pictures, earned, wearing }: PackedWardrobe): string {
  const packed = [pictures, wearing.pip, wearing.fig, ...earned].join(".");
  return `${window.location.origin}/wardrobe#${MARK}=${packed}`;
}

/** Null when it isn't one of these links, or has been damaged. */
export function wardrobeFrom(hash: string): PackedWardrobe | null {
  const packed = new URLSearchParams(hash.replace(/^#/, "")).get(MARK);
  const [count = "", pip = "", fig = "", ...looks] = packed?.split(".") ?? [];
  const pictures = Number(count);
  if (!/^\d+$/.test(count) || pictures > MOST_PICTURES || !isLook(pip) || !isLook(fig)) return null;
  return {
    pictures,
    wearing: { pip, fig },
    earned: looks.filter((id): id is LookId => isLook(id)),
  };
}
