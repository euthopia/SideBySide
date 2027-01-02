import { createExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import type { SwitchBoard } from "@shared/switches.ts";
import { afterEach, describe, expect, it } from "vitest";
import worker from "../index.ts";
import { bearer, call, post, request } from "../testing/api.ts";

const ADMIN_TOKEN = "a-long-enough-test-token";

const turn = (name: string, on: boolean, token = ADMIN_TOKEN) =>
  worker.fetch(
    request(`/api/admin/switches/${name}`, {
      method: "PUT",
      headers: bearer(token),
      body: JSON.stringify({ on }),
    }),
    { ...env, ADMIN_TOKEN },
    createExecutionContext(),
  );
const board = async (): Promise<SwitchBoard> => (await call("/api/switches")).json();
const startHeart = () => call("/api/hearts", { method: "POST", body: new Uint8Array([1, 2, 3]) });

afterEach(async () => {
  await turn("hearts", true);
  await turn("days", true);
});

describe("the switches", () => {
  it("leave everything on until the owner says otherwise", async () => {
    expect(await board()).toEqual({ off: [] });
    expect((await turn("hearts", false)).status).toBe(200);
    expect(await board()).toEqual({ off: ["hearts"] });
    await turn("hearts", true);
    expect(await board()).toEqual({ off: [] });
  });

  it("belong to the owner", async () => {
    expect((await turn("hearts", false, "a-wrong-but-long-token")).status).toBe(401);
    expect((await turn("booth", false)).status).toBe(404);
    expect(await board()).toEqual({ off: [] });
  });

  it("stop new hearts and keep the ones already sent", async () => {
    const started = await startHeart();
    const heart: { heartId: string; senderKey: string } = await started.json();
    await turn("hearts", false);

    const refused = await startHeart();
    expect(refused.status).toBe(503);
    expect(await refused.json()).toEqual({ error: "switched-off" });
    const existing = await call(`/api/hearts/${heart.heartId}`, {
      headers: bearer(heart.senderKey),
    });
    expect(existing.status).toBe(200);
  });

  it("stop new pairs from starting Day by Day", async () => {
    await turn("days", false);
    expect((await post("/api/duos", { name: "sealed-name" })).status).toBe(503);
  });
});
