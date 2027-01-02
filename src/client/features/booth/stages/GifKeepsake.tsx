import type { ReactNode } from "react";
import { useIsOn } from "../../../switches/index.ts";
import { gifFile } from "../hooks/useKeepsake.ts";
import type { StripPrints } from "../hooks/useStripPrints.ts";
import { ExtraKeepsake } from "./ExtraKeepsake.tsx";

export interface KeepsakeOfferProps {
  readonly prints: StripPrints;
  readonly onSave: (files: readonly File[]) => void;
  readonly sharing: (files: readonly File[]) => ReactNode;
}

/** The same four photos as a silent loop. */
export function GifKeepsake({ prints, onSave, sharing }: KeepsakeOfferProps) {
  if (!useIsOn("gif")) return null;
  return (
    <ExtraKeepsake
      noun="GIF"
      made={prints.gif}
      preview={(url) => <img src={url} alt="Your four photos, looping" />}
      asFile={gifFile}
      onRequest={() => prints.request("gif")}
      onSave={onSave}
      sharing={sharing}
    />
  );
}
