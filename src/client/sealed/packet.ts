import * as v from "valibot";
import { open, seal } from "./box.ts";
import { pack, unpack } from "./bundle.ts";

/** What one person sends the other. The server only ever sees it sealed. */
export interface PhotoPacket {
  readonly photos: readonly Blob[];
  /** Whether the person who sealed this is happy for the finished picture to be shared. */
  readonly mayShare: boolean;
}

const factsSchema = v.object({ mayShare: v.boolean() });

export const sealPacket = async (
  { photos, mayShare }: PhotoPacket,
  secret: string,
): Promise<Blob> => seal(await pack({ mayShare }, photos), secret);

/** Rejects when the link was cut short or the packet was altered on the way. */
export async function openPacket(sealed: ArrayBuffer, secret: string): Promise<PhotoPacket> {
  const { facts, photos } = unpack(await open(sealed, secret), factsSchema);
  return { photos, mayShare: facts.mayShare };
}
