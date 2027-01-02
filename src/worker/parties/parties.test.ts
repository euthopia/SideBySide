import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import {
  CONTRIBUTOR_HEADER,
  type CreatePartyResponse,
  DOOR_STAYS_OPEN_MS,
  MAX_CONTRIBUTIONS_EACH,
  MAX_CONTRIBUTORS,
  MAX_SEALED_CONTRIBUTION_BYTES,
  MAX_SEALED_SMALL_COPY_BYTES,
  PARTY_KEPT_MS,
  type PartyView,
  PLANNED_AHEAD_MS,
} from "@shared/party/protocol.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { partyObject } from "../objects.ts";
import { bearer, call, post } from "../testing/api.ts";

const ORGANISER = "o".repeat(43);
const GUEST = "g".repeat(43);
const HOUR = 3_600_000;
const STRIP = new Uint8Array([7, 7, 7]);

const keyOf = (phone: number) => `phone-${phone}`.padEnd(43, "x");
const idOf = (number: number) => `strip-${number}`.padEnd(22, "x");

const plan = (change: object = {}) => ({
  organiserKey: ORGANISER,
  guestKey: GUEST,
  details: "ZGV0YWlscw",
  keyring: "a2V5cmluZw",
  endsAt: Date.now() + 5 * HOUR,
  ...change,
});

const start = async (change?: object): Promise<string> =>
  ((await (await post("/api/parties", plan(change))).json()) as CreatePartyResponse).partyId;

const ask = (method: string, path: string, key: string, init: RequestInit = {}) =>
  call(`/api/parties/${path}`, {
    method,
    ...init,
    headers: { ...bearer(key), ...(init.headers as Record<string, string>) },
  });

const give = async (party: string, id: string, phone = 1, body: BodyInit = STRIP, key = GUEST) =>
  (
    await ask("PUT", `${party}/contributions/${id}`, key, {
      body,
      headers: { [CONTRIBUTOR_HEADER]: keyOf(phone) },
    })
  ).status;
const takeBack = async (party: string, id: string, phone: number) =>
  (
    await ask("DELETE", `${party}/contributions/${id}`, GUEST, {
      headers: { [CONTRIBUTOR_HEADER]: keyOf(phone) },
    })
  ).status;
const SMALL = new Uint8Array([1, 2]);
const addSmall = async (party: string, id: string, phone = 1, body = SMALL, key = GUEST) =>
  (
    await ask("PUT", `${party}/contributions/${id}/small`, key, {
      body,
      headers: { [CONTRIBUTOR_HEADER]: keyOf(phone) },
    })
  ).status;
const readSmall = (party: string, id: string, key = ORGANISER) =>
  ask("GET", `${party}/contributions/${id}/small`, key);
const view = async (party: string, key: string): Promise<PartyView> =>
  (await ask("GET", party, key)).json();
const door = (party: string, key: string, open: boolean) =>
  ask("PUT", `${party}/door`, key, { body: JSON.stringify({ open }) });
const move = (party: string, key: string, endsAt: number) =>
  ask("PUT", `${party}/day`, key, { body: JSON.stringify({ details: "bmV3", endsAt }) });
const idsIn = (seen: PartyView) =>
  seen.role === "organiser" ? seen.contributions.map(({ id }) => id) : null;

afterEach(() => vi.useRealTimers());

describe("a party", () => {
  it("collects strips that only the organiser can fetch", async () => {
    const party = await start();
    expect(await give(party, idOf(1), 1)).toBe(204);
    expect(await give(party, idOf(2), 2)).toBe(204);

    expect(await view(party, ORGANISER)).toMatchObject({
      role: "organiser",
      keyring: "a2V5cmluZw",
      contributions: [
        { id: idOf(1), contributor: 1 },
        { id: idOf(2), contributor: 2 },
      ],
      contributors: 2,
    });
    const fetched = await ask("GET", `${party}/contributions/${idOf(1)}`, ORGANISER);
    expect(new Uint8Array(await fetched.arrayBuffer())).toEqual(STRIP);
    expect(fetched.headers.get("cache-control")).toBe("no-store");
  });

  it("tells a guest its details and nothing about anyone else", async () => {
    const party = await start();
    await give(party, idOf(1));
    const seen = await view(party, GUEST);
    expect(Object.keys(seen).toSorted()).toEqual(
      ["closesAt", "details", "erasedAt", "isOpen", "role"].toSorted(),
    );
    expect((await ask("GET", `${party}/contributions/${idOf(1)}`, GUEST)).status).toBe(403);
  });

  it("is nothing at all to somebody without a key", async () => {
    const party = await start();
    for (const key of ["", "z".repeat(43)]) {
      expect((await ask("GET", party, key)).status).toBe(401);
      expect(await give(party, idOf(1), 1, STRIP, key)).toBe(401);
    }
    expect((await ask("GET", "n".repeat(22), ORGANISER)).status).toBe(404);
    expect((await ask("GET", "short", ORGANISER)).status).toBe(404);
  });
});

describe("giving", () => {
  it("counts a repeated request once, and never lets one phone replace another’s", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    expect(await give(party, idOf(1), 1)).toBe(204);
    expect(await give(party, idOf(1), 2)).toBe(403);
    expect(idsIn(await view(party, ORGANISER))).toEqual([idOf(1)]);
  });

  it("is for guests", async () => {
    const party = await start();
    expect(await give(party, idOf(1), 1, STRIP, ORGANISER)).toBe(403);
  });

  it("needs to know which phone it is", async () => {
    const party = await start();
    const path = `${party}/contributions/${idOf(1)}`;
    expect((await ask("PUT", path, GUEST, { body: STRIP })).status).toBe(400);
  });

  it("has room for a few from each phone, and for so many phones", async () => {
    const party = await start();
    for (let strip = 0; strip < MAX_CONTRIBUTIONS_EACH; strip++) {
      expect(await give(party, idOf(strip), 1)).toBe(204);
    }
    expect(await give(party, idOf(99), 1)).toBe(409);
    for (let phone = 2; phone <= MAX_CONTRIBUTORS; phone++) {
      expect(await give(party, idOf(100 + phone), phone)).toBe(204);
    }
    expect(await give(party, idOf(999), MAX_CONTRIBUTORS + 1)).toBe(409);
    // Someone already in can still give another.
    expect(await give(party, idOf(998), 2)).toBe(204);
  });

  it("refuses strips that are empty or too large", async () => {
    const party = await start();
    expect(await give(party, idOf(1), 1, new Uint8Array())).toBe(400);
    const tooLarge = new Uint8Array(MAX_SEALED_CONTRIBUTION_BYTES + 1);
    expect(await give(party, idOf(1), 1, tooLarge)).toBe(413);
    expect(await give(party, idOf(1), 1, tooLarge.slice(1))).toBe(204);
  });
});

describe("a strip as sharp as it was printed", () => {
  const large = Uint8Array.from({ length: 5_000_000 }, (_, at) => (at * 31 + (at >> 12)) % 251);

  it("comes back exactly as it was given, and leaves nothing behind when it goes", async () => {
    const party = await start();
    expect(await give(party, idOf(1), 1, large)).toBe(204);
    const path = `${party}/contributions/${idOf(1)}`;
    const back = new Uint8Array(await (await ask("GET", path, ORGANISER)).arrayBuffer());
    expect(back.length).toBe(large.length);
    expect(back.every((value, at) => value === large[at])).toBe(true);

    expect(await takeBack(party, idOf(1), 1)).toBe(204);
    await runInDurableObject(partyObject(party), (_, { storage }) => {
      const left = storage.sql.exec("SELECT COUNT(*) AS count FROM pieces").one().count;
      expect(left).toBe(0);
    });
  });

  it("fits in a party that began before strips were this sharp", async () => {
    const party = await start();
    await runInDurableObject(partyObject(party), (_, { storage }) => {
      storage.sql.exec("DROP TABLE pieces");
    });
    await evictDurableObject(partyObject(party));
    expect(await give(party, idOf(1), 1, large)).toBe(204);
  });
});

describe("a small copy", () => {
  it("is added by the phone that gave the strip, and read by the organiser alone", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    expect(await addSmall(party, idOf(1), 2)).toBe(403);
    expect(await addSmall(party, idOf(1), 1, SMALL, ORGANISER)).toBe(403);
    expect(await addSmall(party, idOf(1), 1)).toBe(204);

    const fetched = await readSmall(party, idOf(1));
    expect(new Uint8Array(await fetched.arrayBuffer())).toEqual(SMALL);
    expect(fetched.headers.get("cache-control")).toBe("no-store");
    expect((await readSmall(party, idOf(1), GUEST)).status).toBe(403);
    // The strip itself is as sharp as it was.
    const strip = await ask("GET", `${party}/contributions/${idOf(1)}`, ORGANISER);
    expect(new Uint8Array(await strip.arrayBuffer())).toEqual(STRIP);
  });

  it("is not there for a strip without one, and is nothing without its strip", async () => {
    const party = await start();
    expect(await addSmall(party, idOf(1), 1)).toBe(404);
    await give(party, idOf(1), 1);
    expect((await readSmall(party, idOf(1))).status).toBe(404);
  });

  it("is never swapped for another", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    await addSmall(party, idOf(1), 1);
    expect(await addSmall(party, idOf(1), 1, new Uint8Array([9]))).toBe(204);
    const fetched = await readSmall(party, idOf(1));
    expect(new Uint8Array(await fetched.arrayBuffer())).toEqual(SMALL);
  });

  it("is small, and may arrive just after the door has closed", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    const tooLarge = new Uint8Array(MAX_SEALED_SMALL_COPY_BYTES + 1);
    expect(await addSmall(party, idOf(1), 1, tooLarge)).toBe(413);
    expect(await addSmall(party, idOf(1), 1, new Uint8Array())).toBe(400);
    await door(party, ORGANISER, false);
    expect(await addSmall(party, idOf(1), 1, tooLarge.slice(1))).toBe(204);
  });

  it.each([
    ["its guest takes the strip back", GUEST],
    ["the organiser removes the strip", ORGANISER],
  ])("goes when %s", async (_, key) => {
    const party = await start();
    await give(party, idOf(1), 1);
    await addSmall(party, idOf(1), 1);
    await ask("DELETE", `${party}/contributions/${idOf(1)}`, key, {
      headers: { [CONTRIBUTOR_HEADER]: keyOf(1) },
    });
    expect((await readSmall(party, idOf(1))).status).toBe(404);
    // One that was still on its way comes too late.
    expect(await addSmall(party, idOf(1), 1)).toBe(404);
    await runInDurableObject(partyObject(party), (_object, { storage }) => {
      const left = storage.sql.exec("SELECT COUNT(*) AS count FROM small_copies").one().count;
      expect(left).toBe(0);
    });
  });

  it("goes with the whole party", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    await addSmall(party, idOf(1), 1);
    await ask("DELETE", party, ORGANISER);
    expect((await readSmall(party, idOf(1))).status).toBe(404);
  });

  it("fits in a party that began before there were any", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    await runInDurableObject(partyObject(party), (_, { storage }) => {
      storage.sql.exec("DROP TABLE small_copies");
    });
    await evictDurableObject(partyObject(party));
    expect(await addSmall(party, idOf(1), 1)).toBe(204);
  });
});

describe("taking back", () => {
  it("is for the phone that gave it, and for the organiser", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    await give(party, idOf(2), 2);
    expect(await takeBack(party, idOf(1), 2)).toBe(403);
    expect(await takeBack(party, idOf(1), 1)).toBe(204);
    expect((await ask("DELETE", `${party}/contributions/${idOf(2)}`, ORGANISER)).status).toBe(204);
    expect(await view(party, ORGANISER)).toMatchObject({ contributions: [], contributors: 0 });
    // Gone is gone, whoever asks again.
    expect(await takeBack(party, idOf(1), 1)).toBe(204);
  });

  it("lasts, even when a phone asks again to give what was removed", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    await ask("DELETE", `${party}/contributions/${idOf(1)}`, ORGANISER);
    expect(await give(party, idOf(1), 1)).toBe(204);
    expect(idsIn(await view(party, ORGANISER))).toEqual([]);
  });

  it("still works after the door has closed", async () => {
    const party = await start();
    await give(party, idOf(1), 1);
    await door(party, ORGANISER, false);
    expect(await takeBack(party, idOf(1), 1)).toBe(204);
  });
});

describe("the door", () => {
  it("is the organiser’s to close and open again", async () => {
    const party = await start();
    expect((await door(party, GUEST, false)).status).toBe(403);
    expect((await door(party, ORGANISER, false)).status).toBe(204);
    expect((await view(party, GUEST)).isOpen).toBe(false);
    expect(await give(party, idOf(1))).toBe(403);
    await door(party, ORGANISER, true);
    expect(await give(party, idOf(1))).toBe(204);
  });

  it("closes by itself two days after the party, whatever the organiser says", async () => {
    const endsAt = Date.now() + HOUR;
    const party = await start({ endsAt });
    vi.useFakeTimers({ toFake: ["Date"], now: endsAt + DOOR_STAYS_OPEN_MS - 1 });
    expect(await give(party, idOf(1))).toBe(204);
    vi.setSystemTime(endsAt + DOOR_STAYS_OPEN_MS);
    expect(await give(party, idOf(2))).toBe(403);
    expect(await view(party, ORGANISER)).toMatchObject({
      isOpen: false,
      closesAt: endsAt + DOOR_STAYS_OPEN_MS,
      erasedAt: endsAt + PARTY_KEPT_MS,
    });
  });
});

describe("changing the day", () => {
  it("moves the door and the day it is erased, and keeps the links", async () => {
    const party = await start();
    const endsAt = Date.now() + 400 * 24 * HOUR;
    expect((await move(party, GUEST, endsAt)).status).toBe(403);
    expect((await move(party, ORGANISER, endsAt)).status).toBe(204);
    const dates = { closesAt: endsAt + DOOR_STAYS_OPEN_MS, erasedAt: endsAt + PARTY_KEPT_MS };
    expect(await view(party, GUEST)).toMatchObject({ details: "bmV3", isOpen: true, ...dates });
    await runInDurableObject(partyObject(party), async (_, { storage }) => {
      expect(await storage.getAlarm()).toBe(dates.erasedAt);
    });
  });

  it("never keeps a strip longer than its guest was told", async () => {
    const endsAt = Date.now() + 100 * HOUR;
    const party = await start({ endsAt });
    await give(party, idOf(1));
    expect((await move(party, ORGANISER, endsAt + HOUR)).status).toBe(409);
    expect((await view(party, GUEST)).erasedAt).toBe(endsAt + PARTY_KEPT_MS);
    expect((await move(party, ORGANISER, endsAt - HOUR)).status).toBe(204);
  });

  it("can bring it forward, or put it off after it was held", async () => {
    const endsAt = Date.now() + 100 * HOUR;
    const party = await start({ endsAt });
    expect((await move(party, ORGANISER, endsAt - 90 * HOUR)).status).toBe(204);
    vi.useFakeTimers({ toFake: ["Date"], now: endsAt });
    expect((await view(party, GUEST)).isOpen).toBe(false);
    expect((await move(party, ORGANISER, endsAt + HOUR)).status).toBe(204);
    expect(await give(party, idOf(1))).toBe(204);
  });

  it("leaves a door closed that the organiser closed by hand", async () => {
    const party = await start();
    await door(party, ORGANISER, false);
    await move(party, ORGANISER, Date.now() + 48 * HOUR);
    expect((await view(party, GUEST)).isOpen).toBe(false);
    await door(party, ORGANISER, true);
    expect((await view(party, GUEST)).isOpen).toBe(true);
  });

  it("is for a day that is not over, and not too far away", async () => {
    const party = await start();
    for (const endsAt of [Date.now() - HOUR, Date.now() + PLANNED_AHEAD_MS + 48 * HOUR]) {
      expect((await move(party, ORGANISER, endsAt)).status).toBe(400);
    }
  });

  it("survives an alarm that was already on its way", async () => {
    const party = await start();
    await move(party, ORGANISER, Date.now() + 48 * HOUR);
    await runDurableObjectAlarm(partyObject(party));
    expect((await view(party, GUEST)).isOpen).toBe(true);
    await runInDurableObject(partyObject(party), async (_, { storage }) => {
      expect(await storage.getAlarm()).not.toBeNull();
    });
  });
});

describe("the end of a party", () => {
  it("comes by itself after thirty days", async () => {
    const endsAt = Date.now() + HOUR;
    const party = await start({ endsAt });
    await give(party, idOf(1));
    vi.useFakeTimers({ toFake: ["Date"], now: endsAt + PARTY_KEPT_MS });
    // Even if the clean-up were late, nobody gets an answer after the promised date.
    expect((await ask("GET", party, ORGANISER)).status).toBe(404);
    expect(await runDurableObjectAlarm(partyObject(party))).toBe(true);
    vi.useRealTimers();
    expect((await ask("GET", party, ORGANISER)).status).toBe(404);
  });

  it("is up to the organiser before that, and to nobody else", async () => {
    const party = await start();
    await give(party, idOf(1));
    expect((await ask("DELETE", party, GUEST)).status).toBe(403);
    expect((await ask("DELETE", party, ORGANISER)).status).toBe(204);
    expect((await ask("GET", party, GUEST)).status).toBe(404);
    expect(await give(party, idOf(2))).toBe(404);
  });
});

describe("planning a party", () => {
  it("is for a day that is not over, and not too far away", async () => {
    const status = async (endsAt: number) => (await post("/api/parties", plan({ endsAt }))).status;
    expect(await status(Date.now() - HOUR)).toBe(400);
    expect(await status(Date.now() + PLANNED_AHEAD_MS + 2 * 24 * HOUR)).toBe(400);
    expect(await status(Date.now() + 24 * HOUR)).toBe(201);
  });

  it("needs two different keys, or every guest would be an organiser", async () => {
    expect((await post("/api/parties", plan({ guestKey: ORGANISER }))).status).toBe(400);
  });
});
