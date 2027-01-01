import type { FunnelEvent } from "@shared/room/protocol.ts";
import { deviceStorage } from "./device-storage.ts";
import { request } from "./http.ts";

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
export function track(event: FunnelEvent): void {
  if (analyticsConsent.get() !== "granted") return;
  request("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(event),
    keepalive: true,
  }).catch(() => undefined);
}
