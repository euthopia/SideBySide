/** Bytes in characters that are safe in an address and in JSON. */
export const toUrlSafe = (bytes: ArrayBuffer): string =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

export function fromUrlSafe(text: string): ArrayBuffer {
  const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0)).buffer;
}

const random = (bytes: number): string =>
  toUrlSafe(crypto.getRandomValues(new Uint8Array(bytes)).buffer);

/** A name nothing else will ever have. 22 characters. */
export const newId = (): string => random(16);

/** Proves who is asking, and opens nothing. 43 characters. */
export const newKey = (): string => random(32);
