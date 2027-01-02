import type { RoomStep } from "@shared/ledger/protocol.ts";
import type { FunnelEvent, RoomCredentials } from "@shared/room/protocol.ts";
import { deviceStorage } from "./device-storage.ts";
import { asSeat, request, roomPath } from "./http.ts";

export type AnalyticsConsent = "granted" | "declined";

const STORAGE_KEY = "side-by-side.analytics";

export const analyticsConsent = {
  get(): AnalyticsConsent | "unset" {
    const stored = deviceStorage.read(STORAGE_KEY);
    return stored === "granted" || stored === "declined" ? stored : "unset";
  },
  set(consent: AnalyticsConsent): void {
    deviceStorage.write(STORAGE_KEY, consent);
  },
};

/** Counts a funnel step, only for someone who agreed to it. Never delays or fails the caller. */
export const track = (event: FunnelEvent): void => count("/api/events", event);

/** The same for a step the two people take together. The room counts it once for both phones. */
export const trackRoom = (room: RoomCredentials, step: RoomStep): void =>
  count(roomPath(room, "steps"), { step }, asSeat(room));

function count(path: string, body: unknown, headers: Record<string, string> = {}): void {
  if (analyticsConsent.get() !== "granted") return;
  request(path, {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => undefined);
}
