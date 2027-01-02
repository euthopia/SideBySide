export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Crop {
  readonly source: Size & { readonly x: number; readonly y: number };
  readonly output: Size;
}

export interface CropTarget {
  readonly aspect: number;
  readonly height: number;
  /** Where to cut a frame that is too tall. */
  readonly from?: "middle" | "upper";
}

/** How much of what is cut off comes off the top. */
const ABOVE = { middle: 1 / 2, upper: 1 / 4 } as const;

/** The largest centred area of `frame` with the given aspect, scaled down to at most `height`. */
export function centreCrop(frame: Size, target: CropTarget): Crop {
  const width = Math.min(frame.width, frame.height * target.aspect);
  const height = width / target.aspect;
  const outputHeight = Math.min(target.height, height);
  return {
    source: {
      x: (frame.width - width) / 2,
      y: (frame.height - height) * ABOVE[target.from ?? "middle"],
      width,
      height,
    },
    output: {
      width: Math.round(outputHeight * target.aspect),
      height: Math.round(outputHeight),
    },
  };
}
