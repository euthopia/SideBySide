import { type FilmId, FRAME_ASPECT } from "@shared/booth/vocabulary.ts";
import { useEffect, useRef } from "react";
import type { StripRow } from "../booth/contracts.ts";
import { developRow } from "./photos.ts";

const HEIGHT = 132;
const SIZE = { width: HEIGHT * FRAME_ASPECT, height: HEIGHT } as const;

interface FilmSwatchProps {
  readonly film: FilmId;
  /** The photo to develop, so the choice is made on their own faces. */
  readonly row: StripRow;
  readonly className?: string | undefined;
}

/** One frame of a contact sheet, developed by the code that prints. It has no text: label it. */
export function FilmSwatch({ film, row, className }: FilmSwatchProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let isCurrent = true;
    developRow(row, SIZE, 0, { film }).then(
      (photo) => {
        if (isCurrent) canvasRef.current?.getContext("2d")?.drawImage(photo, 0, 0);
      },
      // The film still has its name, and the strip itself reports any real problem.
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
  }, [film, row]);
  return <canvas ref={canvasRef} className={className} {...SIZE} />;
}
