import type { InviteCardId } from "@shared/booth/vocabulary.ts";
import type { ReactNode } from "react";
import { type LookId, mascotPicture } from "../../mascots/index.ts";
import styles from "./CardArt.module.css";

/**
 * The printed picture on each ticket. Every one has the shape of a booth frame: two halves that
 * meet at the seam in the middle, x = 120.
 */
const ART: Readonly<Record<InviteCardId, () => ReactNode>> = {
  classic: PipAndFigTogether,
  romantic: HeartMissingHalf,
  friendship: PipAndFigInTheRain,
  "long-distance": DayAndNightWindows,
  playful: PipAndFigInCostume,
};

export function CardArt({ card }: { readonly card: InviteCardId }) {
  const Picture = ART[card];
  return (
    <svg viewBox="0 0 240 180" className={styles.art} aria-hidden="true">
      <Picture />
      <path className={styles.seam} d="M120 0V180" />
    </svg>
  );
}

function Halves({ left, right }: { readonly left: string; readonly right: string }) {
  return (
    <>
      <path fill={left} d="M0 0H120V180H0z" />
      <path fill={right} d="M120 0H240V180H120z" />
    </>
  );
}

function HeartMissingHalf() {
  return (
    <>
      <Halves left="var(--cherry)" right="var(--paper)" />
      <path fill="var(--blush)" d="M120 62C108 34 58 36 58 78c0 32 34 50 62 72z" />
      <path className={styles.missing} d="M120 62c12-28 62-26 62 16 0 32-34 50-62 72" />
    </>
  );
}

function PipAndFigTogether() {
  return <Pair left="var(--blush)" right="var(--oatmeal)" look="studio" />;
}

function PipAndFigInTheRain() {
  return <Pair left="#c3e0fa" right="var(--blush)" look="roam" />;
}

function PipAndFigInCostume() {
  return <Pair left="#fbe7b2" right="var(--blush-deep)" look="honey" />;
}

/** Each of them in their own half, leaning on the seam. */
function Pair({ look, ...grounds }: { left: string; right: string; look: LookId }) {
  return (
    <>
      <Halves {...grounds} />
      <image href={mascotPicture(`pip-${look}`)} x="4" y="28" width="132" height="154" />
      <image href={mascotPicture(`fig-${look}`)} x="104" y="28" width="132" height="154" />
    </>
  );
}

function DayAndNightWindows() {
  return (
    <>
      <Halves left="var(--blush)" right="var(--rosewood)" />
      <path fill="var(--paper)" d="M24 28h96v120H24z" />
      <path fill="var(--ink)" d="M120 28h96v120h-96z" />
      <circle cx="82" cy="76" r="20" fill="var(--cherry)" />
      <path fill="var(--rosewood)" d="M24 148v-28c18-14 36-14 52-2 14-12 30-12 44-4v34z" />
      <path fill="var(--blush)" d="M172 52a22 22 0 1 0 22 30 18 18 0 0 1-22-30z" />
      <path fill="var(--cocoa)" d="M120 114h26v-16h22v24h20v-12h28v38h-96z" />
      <path fill="var(--oatmeal)" d="M152 106h5v6h-5zM128 124h5v6h-5zM198 120h5v6h-5z" />
      <path className={styles.frame} d="M24 28h192v120H24zM24 88h192M72 28v120M168 28v120" />
    </>
  );
}
