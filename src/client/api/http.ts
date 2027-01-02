import type { RoomCredentials } from "@shared/room/protocol.ts";

const TIMEOUT_MS = 15_000;
/** For photos. They are large, and a phone at a party or on a train is slow. */
export const PHOTO_TIMEOUT_MS = 180_000;

/** A request that did not succeed. `status` is 0 and `code` "network" when no answer came back. */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly status: number;
  /** The server's `error` word, such as "full" or "unavailable". */
  readonly code: string;

  constructor(status: number, code: string, options?: ErrorOptions) {
    super(`Request failed: ${status} ${code}`, options);
    this.status = status;
    this.code = code;
  }
}

/** Sends a request and returns only successful responses; everything else rejects with ApiError. */
export async function request(
  path: string,
  init: RequestInit = {},
  timeoutMs = TIMEOUT_MS,
): Promise<Response> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  let response: Response;
  try {
    response = await fetch(path, { ...init, signal });
  } catch (cause) {
    throw new ApiError(0, "network", { cause });
  }
  if (!response.ok) throw new ApiError(response.status, await errorCode(response));
  return response;
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await request(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return readJson<T>(response);
}

export async function readJson<T>(response: Response): Promise<T> {
  try {
    return await response.json();
  } catch (cause) {
    throw new ApiError(response.status, "unreadable", { cause });
  }
}

export const asSeat = ({ seatKey }: RoomCredentials) => ({ authorization: `Bearer ${seatKey}` });

export const roomPath = ({ roomId }: RoomCredentials, rest: string): string =>
  `/api/rooms/${encodeURIComponent(roomId)}/${rest}`;

async function errorCode(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  const hasCode = typeof body === "object" && body !== null && "error" in body;
  return hasCode && typeof body.error === "string" ? body.error : "unknown";
}
