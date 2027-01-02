import camera from "../assets/sample/camera.webp";
import chin from "../assets/sample/chin.webp";
import peace from "../assets/sample/peace.webp";
import view from "../assets/sample/view.webp";

/** One made-up person, in the pose each prompt asks for. */
const PICTURES = {
  "peace-by-cheek": peace,
  "chin-on-palm": chin,
  "show-the-view": view,
  "take-a-photo": camera,
} as const;

/** The poses there is a sample photo of, in the order they look best on a strip. */
export const SAMPLE_PROMPTS = Object.keys(PICTURES);

export const samplePictures = (): Promise<ReadonlyMap<string, ImageBitmap>> =>
  Promise.all(
    Object.entries(PICTURES).map(
      async ([promptId, address]) =>
        [promptId, await createImageBitmap(await (await fetch(address)).blob())] as const,
    ),
  ).then((pictures) => new Map(pictures));
