import { LARGEST_HEIGHT, takeStill } from "./still.ts";

/** Opens a picture off this device the right way up, and closes it after use. It can take up 200 MB. */
async function withPicture<T>(
  file: Blob,
  use: (picture: ImageBitmap) => T | Promise<T>,
): Promise<T> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return await use(picture);
  } finally {
    picture.close();
  }
}

export const isTall = (file: Blob): Promise<boolean> =>
  withPicture(file, ({ width, height }) => height > width);

/**
 * The same picture, cut as the camera would have cut it. It is drawn afresh, so where and when it was
 * taken stays behind in the original. A tall one loses more at the bottom, because faces are near the top.
 */
export const cutToShape = (file: Blob, aspect: number): Promise<Blob> =>
  withPicture(file, (image) =>
    takeStill(
      { image, width: image.width, height: image.height, mirrored: false },
      { aspect, height: LARGEST_HEIGHT, from: "upper" },
    ),
  );
