import { beforeEach, describe, expect, it, vi } from "vitest";
import { accessFromLink, heartLink, savedHearts } from "./access.ts";
import { newSecret, open, seal } from "./packet.ts";

const photo = (...bytes: number[]) => new Blob([new Uint8Array(bytes)], { type: "image/jpeg" });
const bytesOf = async (blob: Blob | undefined) =>
  new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer());

describe("sealed packets", () => {
  it("bring back both photos and the answer about sharing", async () => {
    const secret = await newSecret();
    const sealed = await seal({ photos: [photo(1, 2, 3), photo(9)], mayShare: true }, secret);
    const { photos, mayShare } = await open(await sealed.arrayBuffer(), secret);
    expect(mayShare).toBe(true);
    expect(await bytesOf(photos[0])).toEqual(new Uint8Array([1, 2, 3]));
    expect(await bytesOf(photos[1])).toEqual(new Uint8Array([9]));
  });

  it("show nothing of their contents, and never look the same twice", async () => {
    const secret = await newSecret();
    const marker = Array.from({ length: 32 }, () => 0x41);
    const packet = { photos: [photo(...marker)], mayShare: false };
    const [first, second] = await Promise.all([seal(packet, secret), seal(packet, secret)]);
    expect(await first.text()).not.toContain("AAAA");
    expect(await first.text()).not.toContain("mayShare");
    expect(await bytesOf(first)).not.toEqual(await bytesOf(second));
  });

  it("refuse another key, and refuse to open once altered", async () => {
    const secret = await newSecret();
    const sealed = await (
      await seal({ photos: [photo(1)], mayShare: false }, secret)
    ).arrayBuffer();
    await expect(open(sealed, await newSecret())).rejects.toThrow();
    const altered = new Uint8Array(sealed.slice(0));
    altered[20] = (altered[20] ?? 0) ^ 1;
    await expect(open(altered.buffer, secret)).rejects.toThrow();
  });
});

describe("links", () => {
  const access = { heartId: "h".repeat(22), key: "k".repeat(43), secret: "s".repeat(43) };

  it("keep both secrets out of the part that is sent to a server", () => {
    const url = new URL(heartLink(access));
    expect(url.pathname + url.search).toBe(`/heart/${access.heartId}`);
    expect(accessFromLink(access.heartId, url.hash)).toEqual(access);
  });

  it.each(["", "#", "#short.short", `#${"k".repeat(43)}`])(
    "turn down a damaged one: %s",
    (hash) => {
      expect(accessFromLink(access.heartId, hash)).toBeNull();
    },
  );
});

describe("hearts saved on this device", () => {
  beforeEach(() => localStorage.clear());
  const heart = (heartId: string, expiresAt = Date.now() + 1000) => ({
    heartId,
    key: "k",
    secret: "s",
    expiresAt,
  });

  it("are found, replaced, forgotten, and dropped once they expire", () => {
    savedHearts.save(heart("a"));
    savedHearts.save({ ...heart("b"), claimKey: "c" });
    savedHearts.save({ ...heart("a"), key: "new" });
    expect(savedHearts.all().map(({ heartId }) => heartId)).toEqual(["a", "b"]);
    expect(savedHearts.find("a")?.key).toBe("new");
    savedHearts.forget("a");
    expect(savedHearts.find("a")).toBeNull();
    vi.useFakeTimers({ now: Date.now() + 2000 });
    expect(savedHearts.all()).toEqual([]);
    vi.useRealTimers();
  });

  it("survive damaged storage", () => {
    localStorage.setItem("side-by-side.hearts", "{");
    expect(savedHearts.all()).toEqual([]);
  });
});
