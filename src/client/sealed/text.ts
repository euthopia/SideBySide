import { open, seal } from "./box.ts";

/** Short sealed words, such as a name, in characters that are safe in JSON. */
export async function sealText(text: string, secret: string): Promise<string> {
  const sealed = await seal(new TextEncoder().encode(text).buffer, secret);
  const bytes = new Uint8Array(await sealed.arrayBuffer());
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export async function openText(sealed: string, secret: string): Promise<string> {
  const binary = atob(sealed.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(await open(bytes.buffer, secret));
}
