import { beforeEach, describe, expect, it, vi } from "vitest";

const open = async () => (await import("./wardrobe.ts")).wardrobe;

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe("the wardrobe", () => {
  it("starts with the booth overalls, and earns a look with the first picture", async () => {
    const wardrobe = await open();
    expect(wardrobe.get().earned).toEqual(["studio"]);
    expect(wardrobe.countPicture("room-1")).toEqual(["campus"]);
    expect(wardrobe.get().pictures).toBe(1);
  });

  it("counts a picture once, however often it is opened", async () => {
    const wardrobe = await open();
    wardrobe.countPicture("room-1");
    expect(wardrobe.countPicture("room-1")).toEqual([]);
    expect(wardrobe.get().pictures).toBe(1);
  });

  it("dresses them separately, and only in what has been earned", async () => {
    const wardrobe = await open();
    wardrobe.countPicture("room-1");
    wardrobe.wear("pip", "campus");
    wardrobe.wear("fig", "magic");
    expect(wardrobe.get().wearing).toEqual({ pip: "campus", fig: "studio" });
  });

  it("brings another browser’s looks back without losing any from here", async () => {
    const wardrobe = await open();
    wardrobe.countPicture("room-1");
    wardrobe.wear("pip", "campus");
    wardrobe.bringBack({ pictures: 3, earned: ["magic"], wearing: { pip: "magic", fig: "magic" } });
    expect(wardrobe.get()).toMatchObject({
      pictures: 3,
      wearing: { pip: "campus", fig: "studio" },
    });
    expect(new Set(wardrobe.get().earned)).toEqual(
      new Set(["studio", "campus", "berry", "sailor", "magic"]),
    );
  });

  it("never takes a look back after a reload", async () => {
    localStorage.setItem(
      "side-by-side.wardrobe",
      JSON.stringify({
        pictures: 1,
        earned: ["magic"],
        wearing: { pip: "magic", fig: "gone" },
        counted: [],
      }),
    );
    const { earned, wearing } = (await open()).get();
    expect(earned).toEqual(expect.arrayContaining(["magic", "studio", "campus"]));
    expect(wearing).toEqual({ pip: "magic", fig: "studio" });
  });
});
