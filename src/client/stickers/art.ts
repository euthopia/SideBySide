import type { Character, LookId } from "../mascots/index.ts";
import { mascotPicture } from "../mascots/index.ts";
import { PROPS, type PropId, propPicture } from "./props.ts";

export type ArtId = PropId | `${Character}-${LookId}`;

const isProp = (art: ArtId): art is PropId => Object.hasOwn(PROPS, art);

export const artName = (art: ArtId): string =>
  isProp(art) ? PROPS[art] : art.startsWith("pip") ? "Pip" : "Fig";

export const artPicture = (art: ArtId): string =>
  isProp(art) ? propPicture(art) : mascotPicture(art);
