import { HALF_ASPECT } from "@shared/booth/vocabulary.ts";
import { describe, expect, it } from "vitest";
import { centreCrop } from "./crop.ts";

describe("centreCrop", () => {
  it("trims the sides of a landscape frame evenly", () => {
    expect(
      centreCrop({ width: 1920, height: 1440 }, { aspect: HALF_ASPECT, height: 1080 }),
    ).toEqual({
      source: { x: 480, y: 0, width: 960, height: 1440 },
      output: { width: 720, height: 1080 },
    });
  });

  it("trims the top and bottom of a frame narrower than the crop", () => {
    expect(centreCrop({ width: 900, height: 2000 }, { aspect: 1, height: 600 })).toEqual({
      source: { x: 0, y: 550, width: 900, height: 900 },
      output: { width: 600, height: 600 },
    });
  });

  it("keeps more of the top when that is where a face would be", () => {
    const target = { aspect: 1, height: 600, from: "upper" } as const;
    expect(centreCrop({ width: 900, height: 1700 }, target).source).toMatchObject({ x: 0, y: 200 });
    expect(centreCrop({ width: 1700, height: 900 }, target).source).toMatchObject({ x: 400, y: 0 });
  });

  it("never upscales a small camera", () => {
    expect(centreCrop({ width: 640, height: 480 }, { aspect: HALF_ASPECT, height: 1080 })).toEqual({
      source: { x: 160, y: 0, width: 320, height: 480 },
      output: { width: 320, height: 480 },
    });
  });
});
