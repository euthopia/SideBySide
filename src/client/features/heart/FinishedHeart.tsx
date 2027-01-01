import { useState } from "react";
import { useLocation } from "wouter";
import { PictureKeepsake } from "../booth/halves/PictureKeepsake.tsx";
import { formatPrintDate } from "../booth/print-date.ts";

interface FinishedHeartProps {
  readonly left: Blob;
  readonly right: Blob;
  readonly partnerAgrees: boolean;
  readonly keepingNote: string;
  readonly onSaved?: () => void;
}

/** Both halves of a heart, on one card. */
export function FinishedHeart({ keepingNote, ...picture }: FinishedHeartProps) {
  const [, navigate] = useLocation();
  const [date] = useState(() => formatPrintDate(new Date()));
  return (
    <PictureKeepsake
      {...picture}
      title="One heart, finished"
      alt="Your two halves, making one heart"
      date={date}
      fileName="finished-heart"
      note={keepingNote}
      onLeave={() => navigate("/")}
    />
  );
}
