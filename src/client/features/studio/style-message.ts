import type { Style } from "../../booth/contracts.ts";
import { styleName } from "../../style/index.ts";

/** What goes out with a link to a look. */
export const styleMessage = (style: Style): string =>
  `Shot with Side by Side. ${styleName(style)}. Try it with your own photos:`;
