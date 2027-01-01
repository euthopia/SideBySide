import * as v from "valibot";

/** What one person sends the other. The server only ever sees it sealed. */
export interface HeartPacket {
  /** The first half alone, or both halves, left first, once the picture is finished. */
  readonly photos: readonly Blob[];
  /** Whether the person who sealed this is happy for the finished picture to be shared. */
  readonly mayShare: boolean;
}

const IV_BYTES = 12;
const HEADER_LENGTH_BYTES = 4;
const headerSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({ sizes: v.array(v.number()), mayShare: v.boolean() }),
);

/** The secret half of a link, written so it can sit in one. */
export async function newSecret(): Promise<string> {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const { k } = await crypto.subtle.exportKey("jwk", key);
  if (!k) throw new Error("This browser cannot make a key");
  return k;
}

export async function seal({ photos, mayShare }: HeartPacket, secret: string): Promise<Blob> {
  const header = new TextEncoder().encode(
    JSON.stringify({ sizes: photos.map(({ size }) => size), mayShare }),
  );
  const length = new DataView(new ArrayBuffer(HEADER_LENGTH_BYTES));
  length.setUint32(0, header.byteLength);
  const plain = await new Blob([length, header, ...photos]).arrayBuffer();
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await importSecret(secret, "encrypt");
  return new Blob([iv, await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain)]);
}

/** Rejects when the link was cut short or the packet was altered on the way. */
export async function open(sealed: ArrayBuffer, secret: string): Promise<HeartPacket> {
  const key = await importSecret(secret, "decrypt");
  const iv = sealed.slice(0, IV_BYTES);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, sealed.slice(IV_BYTES));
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

const importSecret = (k: string, use: "encrypt" | "decrypt"): Promise<CryptoKey> =>
  crypto.subtle.importKey("jwk", { kty: "oct", k, alg: "A256GCM" }, "AES-GCM", false, [use]);
