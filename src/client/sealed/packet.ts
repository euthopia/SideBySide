import * as v from "valibot";
import { open, seal } from "./box.ts";

/** What one person sends the other. The server only ever sees it sealed. */
export interface PhotoPacket {
  readonly photos: readonly Blob[];
  /** Whether the person who sealed this is happy for the finished picture to be shared. */
  readonly mayShare: boolean;
}

const HEADER_LENGTH_BYTES = 4;
const headerSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({ sizes: v.array(v.number()), mayShare: v.boolean() }),
);

export async function sealPacket({ photos, mayShare }: PhotoPacket, secret: string): Promise<Blob> {
  const header = new TextEncoder().encode(
    JSON.stringify({ sizes: photos.map(({ size }) => size), mayShare }),
  );
  const length = new DataView(new ArrayBuffer(HEADER_LENGTH_BYTES));
  length.setUint32(0, header.byteLength);
  return seal(await new Blob([length, header, ...photos]).arrayBuffer(), secret);
}

/** Rejects when the link was cut short or the packet was altered on the way. */
export async function openPacket(sealed: ArrayBuffer, secret: string): Promise<PhotoPacket> {
  const plain = await open(sealed, secret);
  const photosAt = HEADER_LENGTH_BYTES + new DataView(plain).getUint32(0);
  const header = new TextDecoder().decode(plain.slice(HEADER_LENGTH_BYTES, photosAt));
  const { sizes, mayShare } = v.parse(headerSchema, header);

  let from = photosAt;
  const photos = sizes.map((size) => {
    const photo = new Blob([plain.slice(from, from + size)], { type: "image/jpeg" });
    from += size;
    return photo;
  });
  return { photos, mayShare };
}
