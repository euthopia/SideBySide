import { fromUrlSafe, toUrlSafe } from "./url-safe.ts";

/**
 * Locking bytes for somebody who isn't here, with a key they never have to send. Anyone with the address
 * can send a letter, and only the key opens it. Not even whoever sent it can.
 *
 * Each letter has a key pair of its own (ECDH on P-256, which every browser has). What the two pairs
 * agree on goes through HKDF and locks the letter with AES-GCM.
 */
const CURVE = { name: "ECDH", namedCurve: "P-256" } as const;
/** An uncompressed point. */
const ADDRESS_BYTES = 65;
const IV_BYTES = 12;

export interface Letterbox {
  /** Public. Goes to everyone who may write. */
  readonly address: string;
  /** Private. Opens every letter. */
  readonly key: string;
}

export async function newLetterbox(): Promise<Letterbox> {
  const pair = await crypto.subtle.generateKey(CURVE, true, ["deriveBits"]);
  const [address, key] = await Promise.all([
    crypto.subtle.exportKey("raw", pair.publicKey),
    crypto.subtle.exportKey("pkcs8", pair.privateKey),
  ]);
  return { address: toUrlSafe(address), key: toUrlSafe(key) };
}

/** Seals something for whoever holds the key to this address. Sending it is up to the caller. */
export async function sealLetter(plain: ArrayBuffer, address: string): Promise<Blob> {
  const own = await crypto.subtle.generateKey(CURVE, true, ["deriveBits"]);
  const stamp = await crypto.subtle.exportKey("raw", own.publicKey);
  const lock = await agree(own.privateKey, fromUrlSafe(address), stamp, "encrypt");
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  return new Blob([stamp, iv, await crypto.subtle.encrypt({ name: "AES-GCM", iv }, lock, plain)]);
}

/** Rejects when the key is another letterbox's, or the letter was altered on the way. */
export async function openLetter(letter: ArrayBuffer, key: string): Promise<ArrayBuffer> {
  const own = await crypto.subtle.importKey("pkcs8", fromUrlSafe(key), CURVE, false, [
    "deriveBits",
  ]);
  const stamp = letter.slice(0, ADDRESS_BYTES);
  const lock = await agree(own, stamp, stamp, "decrypt");
  const iv = letter.slice(ADDRESS_BYTES, ADDRESS_BYTES + IV_BYTES);
  return crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    lock,
    letter.slice(ADDRESS_BYTES + IV_BYTES),
  );
}

/** The same lock from either side. The stamp makes it a different one for every letter. */
async function agree(
  own: CryptoKey,
  theirs: ArrayBuffer,
  stamp: ArrayBuffer,
  use: "encrypt" | "decrypt",
): Promise<CryptoKey> {
  const theirKey = await crypto.subtle.importKey("raw", theirs, CURVE, false, []);
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: theirKey }, own, 256);
  const material = await crypto.subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(), info: stamp },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    [use],
  );
}
