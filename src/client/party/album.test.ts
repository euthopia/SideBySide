import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/index.ts";
import { type Album, createAlbum } from "./album.ts";

const contribution = (from: string) => ({
  strip: new Blob([from]),
  from,
  wish: "",
  forEveryone: false,
});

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

  it("gives a big screen a larger copy, with what its guest wrote", async () => {
    const shrink = vi.fn(async () => new Blob(["large"]));
    const album = createAlbum(async (id) => ({ ...contribution(id), forEveryone: true }), shrink);
    expect(await album.poster("a")).toMatchObject({ from: "a" });
    expect(shrink).toHaveBeenCalledWith(expect.any(Blob), 720);
  });

  it("gives a big screen nothing that its guest kept for the host, took back, or that can't be read", async () => {
    const shrink = vi.fn(async () => new Blob(["large"]));
    const failures = new Map([
      ["gone", new ApiError(404, "unavailable")],
      ["damaged", new Error("It does not open")],
    ]);
    const album = createAlbum(async (id) => {
      const failure = failures.get(id);
      if (failure) throw failure;
      return { ...contribution(id), forEveryone: false };
    }, shrink);
    for (const id of ["private", "gone", "damaged"]) expect(await album.poster(id)).toBeNull();
    expect(shrink).not.toHaveBeenCalled();
  });

  it("lets a big screen ask again after the connection drops", async () => {
    const fetchOne = vi.fn(async (id: string) => ({ ...contribution(id), forEveryone: true }));
    fetchOne.mockRejectedValueOnce(new ApiError(0, "network"));
    const album = createAlbum(fetchOne, async (strip) => strip);
    await expect(album.poster("a")).rejects.toThrow();
    await expect(album.poster("a")).resolves.toMatchObject({ from: "a" });
  });

  it("tries again for one that failed", async () => {
    const fetchOne = vi.fn(async (id: string) => contribution(id));
    fetchOne.mockRejectedValueOnce(new Error("The connection dropped"));
    const album = createAlbum(fetchOne);
    await expect(album.open("a")).rejects.toThrow();
    await expect(album.open("a")).resolves.toMatchObject({ from: "a" });
  });

  it("gives them in order, without one that its guest took back meanwhile", async () => {
    const album = createAlbum(async (id) => {
      if (id === "b") throw new ApiError(404, "unavailable");
      return contribution(id);
    });
    expect(await namesIn(album, ["a", "b", "c"])).toEqual(["a", "c"]);
  });

  it("doesn’t pass off a party with a strip missing as the whole of it", async () => {
    const album = createAlbum(async () => {
      throw new ApiError(0, "network");
    });
    await expect(namesIn(album, ["a"])).rejects.toThrow();
  });

  it("puts strips away again, and keeps only what hangs on the wall", async () => {
    const fetchOne = vi.fn(async (id: string) => contribution(id));
    const shrink = vi.fn(async () => new Blob(["small"]));
    const album = createAlbum(fetchOne, shrink);
    const ids = Array.from({ length: 20 }, (_, index) => `${index}`);
    for (const id of ids) await album.glance(id);
    await album.glance("0");
    expect(fetchOne).toHaveBeenCalledTimes(20);
    expect(shrink).toHaveBeenCalledTimes(20);
    await album.open("0");
    expect(fetchOne).toHaveBeenCalledTimes(21);
  });
});

async function namesIn(album: Album, ids: readonly string[]): Promise<string[]> {
  const names: string[] = [];
  for await (const { from } of album.inOrder(ids)) names.push(from);
  return names;
}
