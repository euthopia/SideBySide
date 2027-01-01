import type { FrameId } from "@shared/booth/vocabulary.ts";

export interface FrameDetails {
  readonly name: string;
  /** One line for the chooser and for screen readers. */
  readonly description: string;
}

export const frameDetails: Readonly<Record<FrameId, FrameDetails>> = {
  "ivory-classic": {
    name: "Ivory Classic",
    description: "Warm paper, fine ink lines and a small red seal",
  },
  "cherry-crush": {
    name: "Cherry Crush",
    description: "Cherry red with little cherries and hearts",
  },
  "sunday-morning": {
    name: "Sunday Morning",
    description: "Soft gingham with a stitched paper label",
  },
  "midnight-flash": {
    name: "Midnight Flash",
    description: "Black film with punched edges",
  },
  "red-thread": {
    name: "Red Thread",
    description: "One loose thread that ends in a heart",
  },
  "side-by-side": {
    name: "Side by Side",
    description: "Blush paper and two people holding hands",
  },
};
