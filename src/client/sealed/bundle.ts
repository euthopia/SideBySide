import * as v from "valibot";

/** A few facts and some photos in one run of bytes: a length, the facts as JSON, then the photos. */

const HEADER_LENGTH_BYTES = 4;
const sizesSchema = v.object({ sizes: v.array(v.number()) });

export async function pack(facts: object, photos: readonly Blob[]): Promise<ArrayBuffer> {
  const header = new TextEncoder().encode(
    JSON.stringify({ ...facts, sizes: photos.map(({ size }) => size) }),
  );
  const length = new DataView(new ArrayBuffer(HEADER_LENGTH_BYTES));
  length.setUint32(0, header.byteLength);
  return new Blob([length, header, ...photos]).arrayBuffer();
}

/** Throws when the bytes are not a bundle, or its facts are not the ones expected. */
export function unpack<T>(
  bytes: ArrayBuffer,
  schema: v.GenericSchema<unknown, T>,
): { readonly facts: T; readonly photos: Blob[] } {
  const photosAt = HEADER_LENGTH_BYTES + new DataView(bytes).getUint32(0);
  const text = new TextDecoder().decode(bytes.slice(HEADER_LENGTH_BYTES, photosAt));
  const header: unknown = JSON.parse(text);
  const { sizes } = v.parse(sizesSchema, header);
  let from = photosAt;
  const photos = sizes.map((size) => {
    const photo = new Blob([bytes.slice(from, from + size)], { type: "image/jpeg" });
    from += size;
    return photo;
  });
  return { facts: v.parse(schema, header), photos };
}
