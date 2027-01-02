import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { wardrobe } from "../../mascots/index.ts";
import { PictureKeepsake } from "../booth/halves/PictureKeepsake.tsx";
import { formatPrintDate } from "../booth/print-date.ts";

interface FinishedHeartProps {
  readonly heartId: string;
  readonly left: Blob;
  readonly right: Blob;
  readonly partnerAgrees: boolean;
  readonly keepingNote: string;
  readonly onSaved?: () => void;
  /** In place of simply going home. */
  readonly onLeave?: (() => void) | undefined;
}

/** Both halves of a heart, on one card. */
export function FinishedHeart({ heartId, keepingNote, onLeave, ...picture }: FinishedHeartProps) {
  const [, navigate] = useLocation();
  const [date] = useState(() => formatPrintDate(new Date()));
  useEffect(() => void wardrobe.countPicture(`heart ${heartId}`), [heartId]);
  return (
    <PictureKeepsake
      {...picture}
      title="One heart, finished"
      alt="Your two halves, making one heart"
      date={date}
      fileName="finished-heart"
      note={keepingNote}
      onLeave={onLeave ?? (() => navigate("/"))}
    />
  );
}
