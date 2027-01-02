import type { Style } from "../booth/contracts.ts";
import { filmDetails, frameDetails } from "../strip/index.ts";

/** "Cherry Flash 01 on Red Thread". */
export const styleName = ({ film, frame }: Style): string =>
  `${filmDetails(film).name} on ${frameDetails[frame].name}`;
