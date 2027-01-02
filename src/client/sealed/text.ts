import { open, seal } from "./box.ts";
import { fromUrlSafe, toUrlSafe } from "./url-safe.ts";

/** Short sealed words, such as a name, in characters that are safe in JSON. */
export async function sealText(text: string, secret: string): Promise<string> {
  const sealed = await seal(new TextEncoder().encode(text).buffer, secret);
  return toUrlSafe(await sealed.arrayBuffer());
}

export async function openText(sealed: string, secret: string): Promise<string> {
  return new TextDecoder().decode(await open(fromUrlSafe(sealed), secret));
}
