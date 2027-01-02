import type { Env } from "../env.ts";
import { hashSecret, isSameHash } from "../secrets.ts";
import { HttpError } from "./errors.ts";
import { bearerToken } from "./request.ts";

/** Long enough that guessing through the rate limiter is hopeless. */
const MIN_TOKEN_LENGTH = 20;

/** Lets only the owner through. Without a proper token set, there is no desk to find. */
export async function assertOwner(request: Request, { ADMIN_TOKEN = "" }: Env): Promise<void> {
  if (ADMIN_TOKEN.length < MIN_TOKEN_LENGTH) throw new HttpError(404, "not-found");
  const [given, expected] = await Promise.all([
    hashSecret(bearerToken(request)),
    hashSecret(ADMIN_TOKEN),
  ]);
  if (!isSameHash(given, expected)) throw new HttpError(401, "unauthorized");
}
