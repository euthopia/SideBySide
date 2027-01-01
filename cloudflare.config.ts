import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

/** Approximate and per location: they blunt abuse. Invite keys and host admission are the real gate. */
const perMinute = (namespace: string, limit: number) =>
  bindings.rateLimit({ namespace, simple: { limit, period: 60 } });

export default defineConfig({
  worker: {
    name: "sidebyside",
    compatibilityDate: "2026-12-01",
    entrypoint,
    domains: ["sidebyside.cognitivexr.app"],
    workersDev: false,
    previewUrls: false,
    // Invocation logs would record URLs, and some URLs carry invite keys.
    observability: { enabled: true, logs: { invocationLogs: false } },
    assets: { notFoundHandling: "single-page-application", runWorkerFirst: ["/api/*"] },
    env: {
      CREATE_LIMITER: perMinute("7301", 20),
      INVITE_LIMITER: perMinute("7302", 30),
      EVENT_LIMITER: perMinute("7303", 120),
    },
    exports: {
      RoomObject: exports.durableObject({ storage: "sqlite" }),
      InviteCodeObject: exports.durableObject({ storage: "sqlite" }),
      LedgerObject: exports.durableObject({ storage: "sqlite" }),
    },
  },
});
