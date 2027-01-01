import { beforeEach, describe, expect, it, vi } from "vitest";
import { savedHearts } from "../heart/saved-hearts.ts";
import { accessFromLink, linkTo } from "./access.ts";
import { newSecret } from "./box.ts";
import { openPacket, sealPacket } from "./packet.ts";
import { openText, sealText } from "./text.ts";

const photo = (...bytes: number[]) => new Blob([new Uint8Array(bytes)], { type: "image/jpeg" });
const bytesOf = async (blob: Blob | undefined) =>
  new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer());

describe("sealed packets", () => {
  it("bring back both photos and the answer about sharing", async () => {
    const secret = await newSecret();
    const sealed = await sealPacket({ photos: [photo(1, 2, 3), photo(9)], mayShare: true }, secret);
    const { photos, mayShare } = await openPacket(await sealed.arrayBuffer(), secret);
    expect(mayShare).toBe(true);
    expect(await bytesOf(photos[0])).toEqual(new Uint8Array([1, 2, 3]));
    expect(await bytesOf(photos[1])).toEqual(new Uint8Array([9]));
  });

  it("show nothing of their contents, and never look the same twice", async () => {
    const secret = await newSecret();
    const marker = Array.from({ length: 32 }, () => 0x41);
    const packet = { photos: [photo(...marker)], mayShare: false };
    const [first, second] = await Promise.all([
      sealPacket(packet, secret),
      sealPacket(packet, secret),
    ]);
    expect(await first.text()).not.toContain("AAAA");
    expect(await first.text()).not.toContain("mayShare");
    expect(await bytesOf(first)).not.toEqual(await bytesOf(second));
  });

  it("refuse another key, and refuse to open once altered", async () => {
    const secret = await newSecret();
    const sealed = await (
      await sealPacket({ photos: [photo(1)], mayShare: false }, secret)
    ).arrayBuffer();
    await expect(openPacket(sealed, await newSecret())).rejects.toThrow();
    const altered = new Uint8Array(sealed.slice(0));
    altered[20] = (altered[20] ?? 0) ^ 1;
    await expect(openPacket(altered.buffer, secret)).rejects.toThrow();
  });
});

describe("links", () => {
  const access = { id: "h".repeat(22), key: "k".repeat(43), secret: "s".repeat(43) };

  it("keep both secrets out of the part that is sent to a server", () => {
    const url = new URL(linkTo("heart", access));
    expect(url.pathname + url.search).toBe(`/heart/${access.id}`);
    expect(accessFromLink(access.id, url.hash)).toEqual(access);
  });

  it.each(["", "#", "#short.short", `#${"k".repeat(43)}`])(
    "turn down a damaged one: %s",
    (hash) => {
      expect(accessFromLink(access.id, hash)).toBeNull();
    },
  );
});

describe("sealed words", () => {
  it("come back whole, in any language, and travel safely in JSON", async () => {
    const secret = await newSecret();
    const sealed = await sealText("小美 & Théo", secret);
    expect(sealed).toMatch(/^[\w-]+$/);
    expect(await openText(sealed, secret)).toBe("小美 & Théo");
  });
});

describe("hearts saved on this device", () => {
  beforeEach(() => localStorage.clear());
  const heart = (id: string) => ({ id, key: "k", secret: "s", expiresAt: Date.now() + 1000 });

  it("are replaced, settled, forgotten, and dropped once they expire", () => {
    savedHearts.save({ ...heart("a"), claimKey: "c" });
    savedHearts.save({ ...heart("b"), claimKey: "c" });
    savedHearts.save({ ...heart("a"), key: "new", claimKey: "c" });
    expect(savedHearts.waiting().map(({ id }) => id)).toEqual(["a", "b"]);
    savedHearts.settle("a");
    expect(savedHearts.find("a")?.key).toBe("new");
    expect(savedHearts.waiting().map(({ id }) => id)).toEqual(["b"]);
    savedHearts.forget("b");
    expect(savedHearts.find("b")).toBeNull();
    vi.useFakeTimers({ now: Date.now() + 2000 });
    expect(savedHearts.find("a")).toBeNull();
    vi.useRealTimers();
  });

  it("survive damaged storage", () => {
    localStorage.setItem("side-by-side.hearts", "{");
    expect(savedHearts.waiting()).toEqual([]);
  });
});
