import { randomToken } from "../secrets.ts";

/** A room id and a token only that room can check, so a link needs no lookup table. */
export interface InviteKey {
  readonly roomId: string;
  readonly token: string;
}

const ROOM_ID = /^[\w-]{22}$/;
const INVITE_KEY = /^([\w-]{22})([\w-]{22})$/;

export const newRoomId = (): string => randomToken(128);
export const isRoomId = (text: string): boolean => ROOM_ID.test(text);

export const newInviteKey = (roomId: string): InviteKey => ({ roomId, token: randomToken(128) });

export const formatInviteKey = ({ roomId, token }: InviteKey): string => roomId + token;

export function parseInviteKey(text: string): InviteKey | null {
  const [, roomId, token] = text.match(INVITE_KEY) ?? [];
  return roomId && token ? { roomId, token } : null;
}
