import type { InviteCardId } from "@shared/booth/vocabulary.ts";

interface InviteCard {
  readonly name: string;
  readonly message: string;
}

export const INVITE_CARDS: Readonly<Record<InviteCardId, InviteCard>> = {
  classic: { name: "Classic", message: "Take a photo with me?" },
  romantic: { name: "Romantic", message: "I wish you were here." },
  friendship: { name: "Friendship", message: "We need a new photo together." },
  "long-distance": { name: "Long distance", message: "Different cities, same moment." },
  playful: { name: "Playful", message: "You have four chances to look cute." },
};
