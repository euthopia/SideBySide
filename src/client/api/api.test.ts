import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  analyticsConsent,
  fileReport,
  knock,
  lookupInvite,
  replaceInvite,
  type SavedSeat,
  savedSeat,
  track,
} from "./index.ts";

const fetchMock = vi.fn();

beforeEach(() => {
  localStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("requests", () => {
  it("looks up an invitation without putting it in the address", async () => {
    fetchMock.mockResolvedValue(Response.json({ status: "full" }));
    await expect(lookupInvite("MINT 4207")).resolves.toEqual({ status: "full" });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/invites/lookup");
    expect(JSON.parse(init.body)).toEqual({ invite: "MINT 4207" });
  });

  it("proves the seat when replacing an invitation", async () => {
    const invite = { inviteKey: "new-key", code: "PLUM 1199", expiresAt: 5 };
    fetchMock.mockResolvedValue(Response.json(invite));
    await expect(replaceInvite({ roomId: "r1", seatKey: "secret" })).resolves.toEqual(invite);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/rooms/r1/invite");
    expect(init.headers).toEqual({ authorization: "Bearer secret" });
  });

  it("passes on the server's reason for refusing", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "busy" }, { status: 409 }));
    const refusal = knock({ inviteKey: "key1", name: "Mina" });
    await expect(refusal).rejects.toBeInstanceOf(ApiError);
    await expect(refusal).rejects.toMatchObject({ status: 409, code: "busy" });
  });

  it("describes a failed connection and a non-JSON error the same way", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expect(lookupInvite("key1")).rejects.toMatchObject({ status: 0, code: "network" });
    fetchMock.mockResolvedValueOnce(new Response("<h1>Bad gateway</h1>", { status: 502 }));
    await expect(lookupInvite("key1")).rejects.toMatchObject({ status: 502, code: "unknown" });
  });

  it("accepts a report answered without a body", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }));
    await expect(fileReport({ reason: "other" })).resolves.toBeUndefined();
  });
});

describe("track", () => {
  const event = { name: "saved", mode: "live" } as const;

  it("sends nothing unless the person agreed", () => {
    track(event);
    analyticsConsent.set("declined");
    track(event);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends once agreed and swallows failures", async () => {
    analyticsConsent.set("granted");
    fetchMock.mockRejectedValue(new TypeError("offline"));
    track(event);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe("savedSeat", () => {
  const seat: SavedSeat = {
    roomId: "r1",
    seatKey: "secret",
    role: "host",
    expiresAt: Date.now() + 60_000,
    invite: { inviteKey: "key", code: "MINT 4207", expiresAt: 9 },
  };

  it("survives a reload until it is cleared", () => {
    savedSeat.save(seat);
    expect(savedSeat.load()).toEqual(seat);
    savedSeat.clear();
    expect(savedSeat.load()).toBeNull();
  });

  it("ignores an expired seat", () => {
    savedSeat.save({ ...seat, expiresAt: Date.now() - 1 });
    expect(savedSeat.load()).toBeNull();
  });

  it("keeps the seat for as long as the page is open where storage is blocked", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new DOMException("", "SecurityError");
      },
      setItem: () => {
        throw new DOMException("", "QuotaExceededError");
      },
    });
    expect(() => savedSeat.save(seat)).not.toThrow();
    expect(savedSeat.load()).toEqual(seat);
    savedSeat.clear();
    expect(savedSeat.load()).toBeNull();
  });
});
