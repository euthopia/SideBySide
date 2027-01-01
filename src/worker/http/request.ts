import * as v from "valibot";
import { HttpError } from "./errors.ts";

const MAX_JSON_BYTES = 8_000;

/** Reads a body without trusting Content-Length, giving up as soon as it grows past the limit. */
export async function readBody(request: Request, maxBytes: number): Promise<Uint8Array> {
  const tooLarge = new HttpError(413, "too-large");
  if (Number(request.headers.get("content-length")) > maxBytes) throw tooLarge;

  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > maxBytes) throw tooLarge;
    chunks.push(chunk);
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/** A body the server cannot read, and only measures. */
export async function readSealed(request: Request, maxBytes: number): Promise<Uint8Array> {
  const sealed = await readBody(request, maxBytes);
  if (sealed.byteLength === 0) throw new HttpError(400, "invalid-request");
  return sealed;
}

export async function readJson<const S extends v.GenericSchema>(
  request: Request,
  schema: S,
): Promise<v.InferOutput<S>> {
  const body = await readBody(request, MAX_JSON_BYTES);
  const result = v.safeParse(schema, parseJson(new TextDecoder().decode(body)));
  if (!result.success) throw new HttpError(400, "invalid-request");
  return result.output;
}

/** Undefined when the text is not JSON; no schema accepts that. */
export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** An empty string when absent, which matches no key. */
export const bearerToken = (request: Request): string =>
  request.headers.get("authorization")?.match(/^Bearer (\S{1,128})$/i)?.[1] ?? "";

/** Browsers always send Origin on these requests; other clients may omit it. */
export function assertSameOrigin(request: Request): void {
  const isReadOnly = request.method === "GET" && !request.headers.has("upgrade");
  const origin = request.headers.get("origin");
  if (isReadOnly || origin === null) return;
  if (!URL.canParse(origin) || new URL(origin).host !== new URL(request.url).host) {
    throw new HttpError(403, "forbidden");
  }
}

export async function assertWithinLimit(request: Request, limiter: RateLimit): Promise<void> {
  const key = request.headers.get("cf-connecting-ip") ?? "unknown";
  const { success } = await limiter.limit({ key });
  if (!success) throw new HttpError(429, "slow-down");
}
