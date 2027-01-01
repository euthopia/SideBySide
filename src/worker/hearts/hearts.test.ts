import { runDurableObjectAlarm } from "cloudflare:test";
import {
  type CreateHeartResponse,
  HEART_LIFETIME_MS,
  type HeartView,
  MAX_SEALED_BYTES,
} from "@shared/heart/protocol.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { heartObject } from "../objects.ts";
import { bearer, call } from "../testing/api.ts";

const FIRST = new Uint8Array([1, 2, 3]);
const BOTH = new Uint8Array([4, 5, 6, 7]);
const RECIPIENT = "r".repeat(43);

const start = async (): Promise<CreateHeartResponse> =>
  (await call("/api/hearts", { method: "POST", body: FIRST })).json();

const ask = (method: string, path: string, key: string, body?: BodyInit) =>
  call(`/api/hearts/${path}`, { method, headers: bearer(key), ...(body && { body }) });

const claim = ({ heartId, claimKey }: CreateHeartResponse, recipientKey = RECIPIENT) =>
  ask("POST", `${heartId}/claim`, claimKey, JSON.stringify({ recipientKey }));

const statusFor = async (heartId: string, key: string): Promise<HeartView> =>
  (await ask("GET", heartId, key)).json();

const packetFor = async (heartId: string, key: string) => {
  const response = await ask("GET", `${heartId}/packet`, key);
  return response.ok ? new Uint8Array(await response.arrayBuffer()) : response.status;
};

afterEach(() => vi.useRealTimers());

describe("finishing a heart in turns", () => {
  it("carries each packet to the one person it is for, then forgets it", async () => {
    const heart = await start();
    const { heartId, senderKey, claimKey } = heart;
    expect(await statusFor(heartId, claimKey)).toMatchObject({
      role: "invited",
      status: "waiting",
    });
    expect(await packetFor(heartId, claimKey)).toBe(403);

    expect((await claim(heart)).status).toBe(204);
    expect(await packetFor(heartId, RECIPIENT)).toEqual(FIRST);
    expect(await packetFor(heartId, senderKey)).toBe(403);

    expect((await ask("PUT", `${heartId}/packet`, RECIPIENT, BOTH)).status).toBe(204);
    expect(await packetFor(heartId, RECIPIENT)).toBe(403);
    expect(await packetFor(heartId, senderKey)).toEqual(BOTH);

    expect((await ask("DELETE", `${heartId}/packet`, senderKey)).status).toBe(204);
    expect(await packetFor(heartId, senderKey)).toBe(403);
    expect(await statusFor(heartId, senderKey)).toMatchObject({ status: "finished" });
  });

  it("lets only the first person accept, however often they ask", async () => {
    const heart = await start();
    expect((await claim(heart)).status).toBe(204);
    expect((await claim(heart)).status).toBe(204);
    expect((await claim(heart, "x".repeat(43))).status).toBe(409);
    expect(await packetFor(heart.heartId, "x".repeat(43))).toBe(401);
  });

  it("keeps the first answer when it is sent twice", async () => {
    const heart = await start();
    await claim(heart);
    await ask("PUT", `${heart.heartId}/packet`, RECIPIENT, BOTH);
    expect((await ask("PUT", `${heart.heartId}/packet`, RECIPIENT, FIRST)).status).toBe(204);
    expect(await packetFor(heart.heartId, heart.senderKey)).toEqual(BOTH);
  });

  it("ends for everyone when it is withdrawn or declined", async () => {
    const withdrawn = await start();
    await ask("DELETE", withdrawn.heartId, withdrawn.senderKey);
    expect((await claim(withdrawn)).status).toBe(404);

    const declined = await start();
    await ask("DELETE", declined.heartId, declined.claimKey);
    expect((await ask("GET", declined.heartId, declined.senderKey)).status).toBe(404);
  });

  it("does not let a forwarded link end a heart that someone has accepted", async () => {
    const heart = await start();
    await claim(heart);
    expect((await ask("DELETE", heart.heartId, heart.claimKey)).status).toBe(403);
    expect(await packetFor(heart.heartId, RECIPIENT)).toEqual(FIRST);
  });

  it("erases everything after seven days", async () => {
    const { heartId, senderKey, expiresAt } = await start();
    expect(expiresAt - Date.now()).toBeGreaterThan(HEART_LIFETIME_MS - 5_000);
    vi.useFakeTimers({ toFake: ["Date"], now: expiresAt });
    expect((await ask("GET", heartId, senderKey)).status).toBe(404);
    await runDurableObjectAlarm(heartObject(heartId));
    vi.useRealTimers();
    expect((await ask("GET", heartId, senderKey)).status).toBe(404);
  });

  it("refuses packets that are empty or too large, and addresses that cannot exist", async () => {
    const send = (body: Uint8Array<ArrayBuffer>) => call("/api/hearts", { method: "POST", body });
    expect((await send(new Uint8Array())).status).toBe(400);
    expect((await send(new Uint8Array(MAX_SEALED_BYTES + 1))).status).toBe(413);
    expect((await send(new Uint8Array(MAX_SEALED_BYTES))).status).toBe(201);
    expect((await ask("GET", "short", RECIPIENT)).status).toBe(404);
  });
});
