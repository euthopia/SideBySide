export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Crop {
  readonly source: Size & { readonly x: number; readonly y: number };
  readonly output: Size;
}

/** The largest centred area of `frame` with the given aspect, scaled down to at most `height`. */
export function centreCrop(frame: Size, target: { aspect: number; height: number }): Crop {
  const width = Math.min(frame.width, frame.height * target.aspect);
  const height = width / target.aspect;
  const outputHeight = Math.min(target.height, height);
  return {
    source: { x: (frame.width - width) / 2, y: (frame.height - height) / 2, width, height },
    output: {
      width: Math.round(outputHeight * target.aspect),
      height: Math.round(outputHeight),
    },
  };
}
