import { inviteCodeObject } from "../objects.ts";
import { hashSecret } from "../secrets.ts";
import { formatInviteKey, type InviteKey, newInviteKey, parseInviteKey } from "./invite-key.ts";
import { newShortCode, parseShortCode } from "./short-code.ts";

export interface Invitation {
  readonly inviteKey: string;
  /** What the room keeps to recognise the invitation without being able to recreate it. */
  readonly tokenHash: Uint8Array;
  readonly code: string;
}

/** With millions of codes and few rooms, needing even a second attempt is rare. */
const MAX_ATTEMPTS = 8;

export async function issueInvitation(roomId: string, expiresAt: number): Promise<Invitation> {
  const key = newInviteKey(roomId);
  const inviteKey = formatInviteKey(key);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const code = newShortCode();
    if (await inviteCodeObject(code).reserve(inviteKey, expiresAt)) {
      return { inviteKey, tokenHash: await hashSecret(key.token), code };
    }
  }
  throw new Error("No free invite code found");
}

/** Takes what someone opened or typed, a link's key or a spoken code. Reserves nothing. */
export async function resolveInvitation(text: string): Promise<InviteKey | null> {
  const code = parseShortCode(text);
  const inviteKey = code ? await inviteCodeObject(code).resolve() : text;
  return inviteKey ? parseInviteKey(inviteKey) : null;
}
