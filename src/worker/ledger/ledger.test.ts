import { createExecutionContext, runDurableObjectAlarm } from "cloudflare:test";
import { env } from "cloudflare:workers";
import type { LedgerSummary } from "@shared/ledger/protocol.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../index.ts";
import { ledgerObject } from "../objects.ts";
import { bearer, post, request } from "../testing/api.ts";

const ADMIN_TOKEN = "a-long-enough-test-token";

const readLedger = (token: string, secrets = { ADMIN_TOKEN }) =>
  worker.fetch(
    request("/api/admin/ledger", { headers: bearer(token) }),
    { ...env, ...secrets },
    createExecutionContext(),
  );

const summary = async (): Promise<LedgerSummary> => (await readLedger(ADMIN_TOKEN)).json();

afterEach(() => vi.useRealTimers());

describe("the ledger", () => {
  it("does not exist until an admin token is set, and then needs it", async () => {
    const withoutSecret = await worker.fetch(
      request("/api/admin/ledger", { headers: bearer(ADMIN_TOKEN) }),
      env,
      createExecutionContext(),
    );
    expect(withoutSecret.status).toBe(404);
    expect((await readLedger("wrong")).status).toBe(401);
    expect((await readLedger(ADMIN_TOKEN)).status).toBe(200);
  });

  it("counts events by day, name and mode", async () => {
    for (const mode of ["live", "live", "solo"]) {
      expect((await post("/api/events", { name: "saved", mode })).status).toBe(202);
    }
    const day = new Date().toISOString().slice(0, 10);
    await vi.waitFor(async () =>
      expect((await summary()).counts).toEqual([
        { day, name: "saved", mode: "live", count: 2 },
        { day, name: "saved", mode: "solo", count: 1 },
      ]),
    );
  });

  it("refuses events it does not know", async () => {
    expect((await post("/api/events", { name: "hostName", mode: "live" })).status).toBe(400);
  });

  it("files a report and forgets it after 180 days", async () => {
    const filed = await post("/api/reports", { reason: "other", details: "It was unkind." });
    expect(filed.status).toBe(202);
    expect((await summary()).reports).toMatchObject([
      { reason: "other", details: "It was unkind.", contact: "", invite: "" },
    ]);
    const ledger = ledgerObject();
    const dayMs = 86_400_000;
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 179 * dayMs });
    await runDurableObjectAlarm(ledger);
    expect((await summary()).reports).toHaveLength(1);
    vi.setSystemTime(Date.now() + 2 * dayMs);
    await runDurableObjectAlarm(ledger);
    expect((await summary()).reports).toHaveLength(0);
  });
});
