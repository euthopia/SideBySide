import { useState } from "react";
import { type SaveAttempt, saveFiles } from "../deliver-files.ts";
import type { Rendered } from "./useRendered.ts";
import type { StripPrints } from "./useStripPrints.ts";

/** How someone takes the strip home. Two files are two copies of the single strip. */
export type PrintFormat = "strip" | "sheet" | "two-files";

export interface Keepsake {
  readonly format: PrintFormat;
  /** The picture for the chosen format. */
  readonly picture: Rendered;
  /** Empty until the picture is drawn. */
  readonly files: readonly File[];
  readonly attempt: SaveAttempt | null;
  choose(format: PrintFormat): void;
  save(files: readonly File[]): Promise<void>;
}

/** The chosen print format, its files, and how the last save went. */
export function useKeepsake(prints: StripPrints, onSaved: () => void): Keepsake {
  const [format, setFormat] = useState<PrintFormat>("strip");
  const [attempt, setAttempt] = useState<SaveAttempt | null>(null);
  const picture = format === "sheet" ? prints.sheet : prints.strip;

  return {
    format,
    picture,
    files: picture.status === "ready" ? printFiles(format, picture.blob) : [],
    attempt,
    choose: (next) => {
      if (next === "sheet") prints.request("sheet");
      setFormat(next);
      setAttempt(null);
    },
    save: async (files) => {
      const result = await saveFiles(files);
      setAttempt(result);
      if (result === "menu" || result === "download") onSaved();
    },
  };
}

function printFiles(format: PrintFormat, blob: Blob | null): File[] {
  if (!blob) return [];
  const named = (name: string) => new File([blob], `${name}.jpg`, { type: "image/jpeg" });
  switch (format) {
    case "strip":
      return [named("side-by-side")];
    case "sheet":
      return [named("side-by-side-two-copies")];
    case "two-files":
      return [named("side-by-side-1"), named("side-by-side-2")];
  }
}

export const gifFile = (blob: Blob): File =>
  new File([blob], "side-by-side.gif", { type: "image/gif" });

export const revealFile = (blob: Blob): File =>
  new File([blob], "side-by-side.mp4", { type: "video/mp4" });
