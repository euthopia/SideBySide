import { bindings, defineConfig, exports } from "cf/config";
import { ENVIRONMENTS, isEnvironmentName } from "./environments.ts";
import { RELEASE } from "./release.ts";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

/** Approximate and per location: they blunt abuse. Invite keys and host admission are the real gate. */
const perMinute = (namespace: string, limit: number) =>
  bindings.rateLimit({ namespace, simple: { limit, period: 60 } });

/** Dev servers and tests. It has no domain, so deploying it by accident reaches nobody. */
const LOCAL = {
  name: "local",
  worker: "sidebyside-local",
  domain: null,
  rateLimitNamespaces: { create: "7391", invite: "7392", event: "7393", party: "7394" },
};

export default defineConfig(({ mode }) => {
  const { name, worker, domain, rateLimitNamespaces } = isEnvironmentName(mode)
    ? { name: mode, ...ENVIRONMENTS[mode] }
    : LOCAL;
  return {
    worker: {
      name: worker,
      compatibilityDate: "2026-12-01",
      entrypoint,
      domains: domain ? [domain] : [],
      workersDev: false,
      previewUrls: false,
      // Invocation logs would record URLs, and some URLs carry invite keys.
      observability: { enabled: true, logs: { invocationLogs: false } },
      assets: { notFoundHandling: "single-page-application", runWorkerFirst: ["/api/*"] },
      env: {
        ENVIRONMENT: bindings.text(name),
        VERSION: bindings.text(RELEASE.version),
        COMMIT: bindings.text(RELEASE.commit),
        CREATE_LIMITER: perMinute(rateLimitNamespaces.create, 20),
        INVITE_LIMITER: perMinute(rateLimitNamespaces.invite, 30),
        EVENT_LIMITER: perMinute(rateLimitNamespaces.event, 120),
        // Every guest at a venue shares one address.
        PARTY_LIMITER: perMinute(rateLimitNamespaces.party, 900),
      },
      exports: {
        RoomObject: exports.durableObject({ storage: "sqlite" }),
        InviteCodeObject: exports.durableObject({ storage: "sqlite" }),
        DuoObject: exports.durableObject({ storage: "sqlite" }),
        HeartObject: exports.durableObject({ storage: "sqlite" }),
        PartyObject: exports.durableObject({ storage: "sqlite" }),
        LedgerObject: exports.durableObject({ storage: "sqlite" }),
      },
    },
  };
});
