import { MAX_NAME_LENGTH } from "@shared/room/protocol.ts";

/** Carries a guest's name to their other device, after the # so that it never reaches a server. */
export const linkWithName = (inviteKey: string, name: string): string =>
  `${window.location.origin}/join/${inviteKey}#${new URLSearchParams({ name: name.trim() })}`;

export const nameInLink = (hash: string): string =>
  new URLSearchParams(hash.slice(1)).get("name")?.slice(0, MAX_NAME_LENGTH) ?? "";
