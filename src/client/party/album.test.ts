import { describe, expect, it, vi } from "vitest";
import { createAlbum } from "./album.ts";

const contribution = (from: string) => ({ strip: new Blob([from]), from, wish: "" });

describe("an album", () => {
  it("fetches each strip once, however often it is looked at", async () => {
    const fetchOne = vi.fn(async (id: string) => contribution(id));
    const album = createAlbum(fetchOne);
    const [first, second] = await Promise.all([album.open("a"), album.open("a")]);
    expect(first).toBe(second);
    expect(fetchOne).toHaveBeenCalledTimes(1);
  });

  it("fetches a few at a time, so a party’s worth doesn’t choke the connection", async () => {
    let under = 0;
    let most = 0;
    const album = createAlbum(async (id) => {
      most = Math.max(most, ++under);
      await new Promise((resolve) => setTimeout(resolve, 1));
      under--;
      return contribution(id);
    });
    const ids = Array.from({ length: 10 }, (_, index) => `${index}`);
    const opened = await Promise.all(ids.map(album.open));
    expect(opened.map(({ from }) => from)).toEqual(ids);
    expect(most).toBe(3);
  });

  it("tries again for one that failed", async () => {
    const fetchOne = vi.fn(async (id: string) => contribution(id));
    fetchOne.mockRejectedValueOnce(new Error("The connection dropped"));
    const album = createAlbum(fetchOne);
    await expect(album.open("a")).rejects.toThrow();
    await expect(album.open("a")).resolves.toMatchObject({ from: "a" });
  });
});
