import type { ShareMedium } from "@shared/booth/vocabulary.ts";
import { useState } from "react";
import { type SaveAttempt, saveFiles } from "../deliver-files.ts";
import type { Rendered } from "./useRendered.ts";
import type { StripPrints } from "./useStripPrints.ts";

/** How someone takes the strip home. */
export type PrintFormat = "strip" | "sheet" | "square" | "cover" | "postcard" | "gif" | "reveal";

/** What a yes to sharing covers. All the still prints count as the strip. */
const mediumOf = (format: PrintFormat): ShareMedium =>
  format === "gif" || format === "reveal" ? format : "strip";

export interface Keepsake {
  readonly format: PrintFormat;
  /** The picture for the chosen format. */
  readonly picture: Rendered;
  readonly medium: ShareMedium;
  /** The print in the chosen shape, or the strip while something that moves is chosen. */
  readonly still: Rendered;
  /** Empty until the picture is drawn. */
  readonly files: readonly File[];
  readonly attempt: SaveAttempt | null;
  choose(format: PrintFormat): void;
  save(): Promise<SaveAttempt>;
}

/** The chosen print format, its files, and how the last save went. */
export function useKeepsake(prints: StripPrints, onSaved: () => void): Keepsake {
  const [format, setFormat] = useState<PrintFormat>("strip");
  const [attempt, setAttempt] = useState<SaveAttempt | null>(null);
  const picture = prints[format];
  const medium = mediumOf(format);
  const files = picture.status === "ready" ? printFiles(format, picture.blob) : [];

  return {
    format,
    picture,
    medium,
    still: medium === "strip" ? picture : prints.strip,
    files,
    attempt,
    choose: (next) => {
      if (next !== "strip") prints.request(next);
      setFormat(next);
      setAttempt(null);
    },
    save: async () => {
      const result = await saveFiles(files);
      setAttempt(result);
      if (result === "menu" || result === "download") onSaved();
      return result;
    },
  };
}

const FILES: Readonly<Record<PrintFormat, { readonly name: string; readonly type: string }>> = {
  strip: { name: "side-by-side.jpg", type: "image/jpeg" },
  sheet: { name: "side-by-side-two-copies.jpg", type: "image/jpeg" },
  square: { name: "side-by-side-square.jpg", type: "image/jpeg" },
  cover: { name: "side-by-side-cover.jpg", type: "image/jpeg" },
  postcard: { name: "side-by-side-postcard.jpg", type: "image/jpeg" },
  gif: { name: "side-by-side.gif", type: "image/gif" },
  reveal: { name: "side-by-side.mp4", type: "video/mp4" },
};

function printFiles(format: PrintFormat, blob: Blob | null): File[] {
  const { name, type } = FILES[format];
  return blob ? [new File([blob], name, { type })] : [];
}
