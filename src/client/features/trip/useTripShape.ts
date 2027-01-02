import { type PhotoShape, SHAPE_ASPECT } from "@shared/booth/vocabulary.ts";
import { useState } from "react";
import { cutToShape, isTall } from "../../camera/index.ts";
import type { Stop } from "../../trip/index.ts";

/** The first photo settles the shape of a trip, whether the camera took it or somebody had it already. */
export function useTripShape(stops: readonly Stop[]) {
  const [chosen, setChosen] = useState<PhotoShape | null>(null);
  const isOpen = stops.length === 0;
  const shape = stops[0]?.shape ?? chosen ?? "landscape";
  return {
    shape,
    /** Null once there is a photo. */
    choose: isOpen ? setChosen : null,
    async cut(file: Blob): Promise<Blob> {
      const isFree = isOpen && chosen === null;
      const own = isFree && (await isTall(file)) ? "portrait" : shape;
      const photo = await cutToShape(file, SHAPE_ASPECT[own]);
      if (isFree) setChosen(own);
      return photo;
    },
  };
}
