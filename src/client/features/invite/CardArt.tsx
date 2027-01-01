import type { InviteCardId } from "@shared/booth/vocabulary.ts";
import type { ReactNode } from "react";
import styles from "./CardArt.module.css";

/**
 * The printed picture on each ticket. Every one has the shape of a booth frame: two halves that
 * meet at the seam in the middle, x = 120.
 */
const ART: Readonly<Record<InviteCardId, () => ReactNode>> = {
  classic: TwoFriendsLeaningIn,
  romantic: HeartMissingHalf,
  friendship: TwoCups,
  "long-distance": DayAndNightWindows,
  playful: FaceInTwoMoods,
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

function TwoFriendsLeaningIn() {
  return (
    <>
      <Halves left="var(--oatmeal)" right="var(--blush-deep)" />
      <path fill="var(--paper)" d="M8 180c2-36 24-54 54-54 32 0 52 18 58 54z" />
      <path fill="var(--cherry)" d="M120 180c4-36 26-52 56-52 32 0 52 18 56 52z" />
      <path
        fill="var(--ink)"
        d="M78 40c30-2 42 20 42 42 0 30 0 52-4 64H42c-4-18-2-34-2-54 0-28 12-50 38-52z"
      />
      <path
        fill="var(--cocoa)"
        d="M166 36c26 0 42 18 42 46 0 12-2 20-6 28h-78c-3-8-4-16-4-26 0-28 18-48 46-48z"
      />
      <circle cx="82" cy="92" r="32" fill="var(--blush)" />
      <circle cx="162" cy="92" r="33" fill="var(--oatmeal)" />
      <path
        fill="var(--ink)"
        d="M50 90c4-22 16-32 34-32 16 0 28 12 30 30-22 0-40-6-48-16-2 8-8 14-16 18z"
      />
      <path
        fill="var(--cocoa)"
        d="M128 92c2-26 16-36 34-36 20 0 32 14 34 34-14-2-24-8-30-16-8 10-22 16-38 18z"
      />
      <g className={styles.line}>
        <path d="M66 96q5-5 10 0M90 96q5-5 10 0M76 107q8 8 16 0" />
        <path d="M145 97q5-5 10 0M170 97q5-5 10 0M154 108q8 8 16 0" />
      </g>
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

function TwoCups() {
  return (
    <>
      <Halves left="var(--blush)" right="var(--rosewood)" />
      <g transform="rotate(9 84 104)">
        <path className={styles.handle} stroke="var(--cherry)" d="M50 86H38a14 14 0 0 0 0 36h14" />
        <path fill="var(--cherry)" d="M48 66h68v62a14 14 0 0 1-14 14H62a14 14 0 0 1-14-14z" />
        <path fill="var(--cocoa)" d="M48 66h68v10H48z" />
      </g>
      <g transform="rotate(-9 156 104)">
        <path className={styles.handle} stroke="var(--paper)" d="M190 86h12a14 14 0 0 1 0 36h-14" />
        <path fill="var(--paper)" d="M124 66h68v62a14 14 0 0 1-14 14h-40a14 14 0 0 1-14-14z" />
        <path fill="var(--cocoa)" d="M124 66h68v10h-68z" />
      </g>
      <g className={styles.line}>
        <path d="M104 40l-6-12M136 40l6-12" />
      </g>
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

function FaceInTwoMoods() {
  return (
    <>
      <Halves left="var(--oatmeal)" right="var(--blush-deep)" />
      <path fill="var(--paper)" d="M120 24a66 66 0 0 0 0 132z" />
      <path fill="var(--blush)" d="M120 24a66 66 0 0 1 0 132z" />
      <circle cx="92" cy="80" r="6" fill="var(--ink)" />
      <path fill="var(--cherry)" d="M120 120h20v10a10 10 0 0 1-20 0z" />
      <g className={styles.line}>
        <path d="M90 104q10 16 30 16h28M138 74l14 7-14 7" />
      </g>
    </>
  );
}
