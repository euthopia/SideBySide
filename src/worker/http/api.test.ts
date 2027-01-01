import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { MAX_STILL_BYTES } from "@shared/room/protocol.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../env.ts";
import worker from "../index.ts";
import { bearer, call, createRoom, ORIGIN, post, putStill, request } from "../testing/api.ts";

/** Calls the Worker with secrets that are unset in the shared test environment. */
async function callWith(secrets: Partial<Env>, path: string, init?: RequestInit) {
  const ctx = createExecutionContext();
  const response = await worker.fetch(request(path, init), { ...env, ...secrets }, ctx);
  await waitOnExecutionContext(ctx);
  return response;
}

afterEach(() => vi.restoreAllMocks());

describe("the API's edges", () => {
  it("says which release is running, and where", async () => {
    const release = { ENVIRONMENT: "uat", VERSION: "1.2.3", COMMIT: "abc123" };
    const response = await callWith(release, "/api/health");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      environment: "uat",
      version: "1.2.3",
      commit: "abc123",
    });
  });

  it("answers unknown paths with a JSON 404", async () => {
    const response = await call("/api/nothing-here");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "not-found" });
  });

  it("refuses changes and sockets from another origin", async () => {
    const elsewhere = { origin: "https://elsewhere.test" };
    const body = { hostName: "Mina", card: "classic" };
    expect((await post("/api/rooms", body, elsewhere)).status).toBe(403);
    expect((await post("/api/rooms", body, { origin: "null" })).status).toBe(403);
    expect((await post("/api/rooms", body, { origin: ORIGIN })).status).toBe(201);
    const { roomId } = await createRoom();
    const upgrade = { headers: { ...elsewhere, upgrade: "websocket" } };
    expect((await call(`/api/rooms/${roomId}/socket`, upgrade)).status).toBe(403);
  });

  it("refuses bodies that are malformed, invalid or oversized", async () => {
    const malformed = await call("/api/rooms", { method: "POST", body: "{" });
    expect(malformed.status).toBe(400);
    expect((await post("/api/rooms", { hostName: "  ", card: "classic" })).status).toBe(400);
    expect((await post("/api/rooms", { hostName: "x".repeat(9_000) })).status).toBe(413);
  });

  it("limits how many rooms one address can open", async () => {
    const headers = { "cf-connecting-ip": "203.0.113.7" };
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) {
      statuses.push(
        (await post("/api/rooms", { hostName: "Mina", card: "classic" }, headers)).status,
      );
    }
    expect(statuses.filter((status) => status === 201)).toHaveLength(20);
    expect(statuses.at(-1)).toBe(429);
  });

  it("refuses a still that is not a JPEG or is too large", async () => {
    const keys = await createRoom();
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    expect((await putStill(keys, "take", png)).status).toBe(415);
    expect((await putStill(keys, "take", png, "image/png")).status).toBe(415);
    const oversized = new Uint8Array(MAX_STILL_BYTES + 1);
    expect((await putStill(keys, "take", oversized)).status).toBe(413);
  });
});

describe("ICE servers", () => {
  const turn = { TURN_KEY_ID: "key-id", TURN_KEY_API_TOKEN: "test-token" };
  const stunOnly = { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] };

  it("needs a seat", async () => {
    const { roomId } = await createRoom();
    const response = await call(`/api/rooms/${roomId}/ice`, { headers: bearer("wrong") });
    expect(response.status).toBe(401);
  });

  it("offers public STUN when TURN is not set up", async () => {
    const { roomId, seatKey } = await createRoom();
    const response = await call(`/api/rooms/${roomId}/ice`, { headers: bearer(seatKey) });
    expect(await response.json()).toEqual(stunOnly);
  });

  it("offers short-lived TURN credentials when it is", async () => {
    const { roomId, seatKey } = await createRoom();
    const iceServers = [{ urls: ["turn:turn.test:3478"], username: "u", credential: "c" }];
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ iceServers }, { status: 201 }));
    const response = await callWith(turn, `/api/rooms/${roomId}/ice`, { headers: bearer(seatKey) });
    expect(await response.json()).toEqual({ iceServers });
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://rtc.live.cloudflare.com/v1/turn/keys/key-id/credentials/generate-ice-servers",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("falls back to STUN when TURN is down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("down", { status: 503 }));
    const { roomId, seatKey } = await createRoom();
    const response = await callWith(turn, `/api/rooms/${roomId}/ice`, { headers: bearer(seatKey) });
    expect(await response.json()).toEqual(stunOnly);
  });
});
