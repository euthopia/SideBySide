import * as v from "valibot";
import type { Env } from "./env.ts";

const iceServersSchema = v.pipe(
  v.array(
    v.object({
      urls: v.union([v.string(), v.array(v.string())]),
      username: v.optional(v.string()),
      credential: v.optional(v.string()),
    }),
  ),
  v.minLength(1),
);
export type IceServers = v.InferOutput<typeof iceServersSchema>;

const STUN_ONLY: IceServers = [{ urls: "stun:stun.cloudflare.com:3478" }];

/** Longer than any sitting, far shorter than a room. Clients ask again when they reconnect. */
const CREDENTIAL_TTL_SECONDS = 4 * 60 * 60;
const TURN_TIMEOUT_MS = 3_000;

/** A call without a relay usually still connects, so trouble here must never stop a session. */
export async function iceServers(env: Env): Promise<IceServers> {
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return STUN_ONLY;
  try {
    return await turnServers(env.TURN_KEY_ID, env.TURN_KEY_API_TOKEN);
  } catch (error) {
    console.warn("TURN credentials unavailable, using STUN only", error);
    return STUN_ONLY;
  }
}

async function turnServers(keyId: string, apiToken: string): Promise<IceServers> {
  const response = await fetch(
    `https://rtc.live.cloudflare.com/v1/turn/keys/${keyId}/credentials/generate-ice-servers`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${apiToken}`, "content-type": "application/json" },
      body: JSON.stringify({ ttl: CREDENTIAL_TTL_SECONDS }),
      signal: AbortSignal.timeout(TURN_TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`TURN service answered ${response.status}`);
  return v.parse(v.object({ iceServers: iceServersSchema }), await response.json()).iceServers;
}
