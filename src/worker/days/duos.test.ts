import { runDurableObjectAlarm } from "cloudflare:test";
import { addDays } from "@shared/days/calendar.ts";
import {
  type CreateDuoResponse,
  type DuoView,
  HALF_LIFETIME_DAYS,
  IDLE_LIFETIME_DAYS,
  MAX_SEALED_HALF_BYTES,
} from "@shared/days/protocol.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { duoObject } from "../objects.ts";
import { bearer, call, post } from "../testing/api.ts";

const RIGHT = "r".repeat(43);
const TODAY = new Date().toISOString().slice(0, 10);
const LEFT_HALF = new Uint8Array([1, 1]);
const RIGHT_HALF = new Uint8Array([2, 2]);

const ask = (method: string, path: string, key: string, body?: BodyInit) =>
  call(`/api/duos/${path}`, { method, headers: bearer(key), ...(body && { body }) });

const start = async (): Promise<CreateDuoResponse> =>
  (await post("/api/duos", { name: "bGVmdA" })).json();

const claim = ({ duoId, claimKey }: CreateDuoResponse, seatKey = RIGHT) =>
  ask("POST", `${duoId}/claim`, claimKey, JSON.stringify({ seatKey, name: "cmlnaHQ" }));

async function pair(): Promise<CreateDuoResponse> {
  const duo = await start();
  await claim(duo);
  return duo;
}

const view = async (duoId: string, key: string): Promise<DuoView> =>
  (await ask("GET", duoId, key)).json();
const add = async (duoId: string, key: string, half: Uint8Array<ArrayBuffer>, day = TODAY) =>
  (await ask("PUT", `${duoId}/days/${day}`, key, half)).status;
const read = async (duoId: string, key: string, seat: string, day = TODAY) => {
  const response = await ask("GET", `${duoId}/days/${day}/${seat}`, key);
  return response.ok ? new Uint8Array(await response.arrayBuffer()) : response.status;
};

afterEach(() => vi.useRealTimers());

describe("day by day", () => {
  it("shows neither half until both are in", async () => {
    const { duoId, seatKey } = await pair();
    expect(await add(duoId, seatKey, LEFT_HALF)).toBe(204);
    expect(await read(duoId, seatKey, "left")).toEqual(LEFT_HALF);
    expect(await read(duoId, RIGHT, "left")).toBe(403);
    expect((await view(duoId, RIGHT)).days).toEqual([
      { day: TODAY, left: true, right: false, ordinal: null },
    ]);

    expect(await add(duoId, RIGHT, RIGHT_HALF)).toBe(204);
    expect(await read(duoId, RIGHT, "left")).toEqual(LEFT_HALF);
    expect(await read(duoId, seatKey, "right")).toEqual(RIGHT_HALF);
    expect(await view(duoId, seatKey)).toMatchObject({
      role: "left",
      names: { left: "bGVmdA", right: "cmlnaHQ" },
      finished: 1,
      days: [{ day: TODAY, left: true, right: true, ordinal: 1 }],
    });
  });

  it("lets either of them set the next visit and clear it, and nobody else", async () => {
    const duo = await start();
    const { duoId, seatKey, claimKey } = duo;
    const plan = async (key: string, visit: string | null) =>
      (await ask("PUT", `${duoId}/visit`, key, JSON.stringify({ visit }))).status;
    expect((await view(duoId, seatKey)).visit).toBeNull();
    expect(await plan(claimKey, "c2VhbGVk")).toBe(403);
    expect(await plan(seatKey, "c2VhbGVk")).toBe(204);
    expect((await view(duoId, claimKey)).visit).toBeNull();

    await claim(duo);
    expect((await view(duoId, RIGHT)).visit).toBe("c2VhbGVk");
    expect(await plan(RIGHT, "not sealed!")).toBe(400);
    expect(await plan(RIGHT, null)).toBe(204);
    expect((await view(duoId, seatKey)).visit).toBeNull();
  });

  it("lets a browser keep a half only once it can never change", async () => {
    const { duoId, seatKey } = await pair();
    const kept = async () =>
      (await ask("GET", `${duoId}/days/${TODAY}/left`, seatKey)).headers.get("cache-control");
    await add(duoId, seatKey, LEFT_HALF);
    expect(await kept()).toBe("no-store");
    await add(duoId, RIGHT, RIGHT_HALF);
    expect(await kept()).toMatch(/^private, .*immutable$/);
  });

  it("lets someone replace their half only while the other has not added theirs", async () => {
    const { duoId, seatKey } = await pair();
    await add(duoId, seatKey, RIGHT_HALF);
    await add(duoId, seatKey, LEFT_HALF);
    await add(duoId, RIGHT, RIGHT_HALF);
    await add(duoId, seatKey, RIGHT_HALF);
    expect(await read(duoId, RIGHT, "left")).toEqual(LEFT_HALF);
    expect((await view(duoId, RIGHT)).finished).toBe(1);
  });

  it("numbers finished days in the order they were finished, and forgives missed ones", async () => {
    const { duoId, seatKey } = await pair();
    const yesterday = addDays(TODAY, -1);
    for (const day of [TODAY, yesterday]) {
      await add(duoId, seatKey, LEFT_HALF, day);
      await add(duoId, RIGHT, RIGHT_HALF, day);
    }
    const { days, finished } = await view(duoId, seatKey);
    expect(finished).toBe(2);
    expect(days.map(({ day, ordinal }) => [day, ordinal])).toEqual([
      [yesterday, 2],
      [TODAY, 1],
    ]);
  });

  it("closes days that are over everywhere, and ones that have not begun", async () => {
    const { duoId, seatKey } = await pair();
    expect(await add(duoId, seatKey, LEFT_HALF, addDays(TODAY, -3))).toBe(403);
    expect(await add(duoId, seatKey, LEFT_HALF, addDays(TODAY, 2))).toBe(403);
    expect(await add(duoId, seatKey, LEFT_HALF, "2027-99-99")).toBe(404);
  });

  it("gives the other seat to the first person who accepts", async () => {
    const duo = await start();
    expect((await view(duo.duoId, duo.claimKey)).role).toBe("invited");
    expect((await claim(duo)).status).toBe(204);
    expect((await claim(duo)).status).toBe(204);
    expect((await claim(duo, "x".repeat(43))).status).toBe(409);
    expect((await ask("GET", duo.duoId, duo.claimKey)).status).toBe(409);
    expect((await ask("DELETE", duo.duoId, duo.claimKey)).status).toBe(403);
    expect(await add(duo.duoId, duo.claimKey, LEFT_HALF)).toBe(403);
  });

  it("is erased for both when either ends it", async () => {
    const { duoId, seatKey } = await pair();
    await add(duoId, seatKey, LEFT_HALF);
    expect((await ask("DELETE", duoId, RIGHT)).status).toBe(204);
    expect((await ask("GET", duoId, seatKey)).status).toBe(404);
  });

  it("drops old photos but keeps the count, and erases a pair that goes quiet", async () => {
    const { duoId, seatKey } = await pair();
    await add(duoId, seatKey, LEFT_HALF);
    await add(duoId, RIGHT, RIGHT_HALF);
    const dayMs = 86_400_000;
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + (HALF_LIFETIME_DAYS + 1) * dayMs });
    await runDurableObjectAlarm(duoObject(duoId));
    expect(await view(duoId, seatKey)).toMatchObject({ days: [], finished: 1 });
    vi.setSystemTime(Date.now() + IDLE_LIFETIME_DAYS * dayMs);
    await runDurableObjectAlarm(duoObject(duoId));
    expect((await ask("GET", duoId, seatKey)).status).toBe(404);
  });

  it("refuses halves that are empty or too large", async () => {
    const { duoId, seatKey } = await pair();
    expect(await add(duoId, seatKey, new Uint8Array())).toBe(400);
    expect(await add(duoId, seatKey, new Uint8Array(MAX_SEALED_HALF_BYTES + 1))).toBe(413);
  });
});
