/** Locking bytes on this device with a key that only travels in a link. AES-GCM, 256 bits. */

const IV_BYTES = 12;

/** The key, written so it can sit in a link. 43 characters. */
export async function newSecret(): Promise<string> {
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const { k } = await crypto.subtle.exportKey("jwk", key);
  if (!k) throw new Error("This browser cannot make a key");
  return k;
}

export async function seal(plain: ArrayBuffer, secret: string): Promise<Blob> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await importSecret(secret, "encrypt");
  return new Blob([iv, await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain)]);
}

/** Rejects when the key is wrong or the bytes were altered on the way. */
export async function open(sealed: ArrayBuffer, secret: string): Promise<ArrayBuffer> {
  const key = await importSecret(secret, "decrypt");
  const iv = sealed.slice(0, IV_BYTES);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, sealed.slice(IV_BYTES));
}

const importSecret = (k: string, use: "encrypt" | "decrypt"): Promise<CryptoKey> =>
  crypto.subtle.importKey("jwk", { kty: "oct", k, alg: "A256GCM" }, "AES-GCM", false, [use]);
