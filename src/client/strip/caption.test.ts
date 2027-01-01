import { describe, expect, it } from "vitest";
import { fitParts } from "./caption.ts";

/** Every character half as wide as the type is tall. */
const measure = (text: string, size: number) => text.length * size * 0.5;

describe("fitting a caption", () => {
  it("keeps short parts together at full size", () => {
    expect(fitParts(["Seoul", "Paris"], 40, 600, measure)).toEqual([
      { text: "Seoul · Paris", size: 40 },
    ]);
  });

  it("shrinks a slightly long line rather than breaking it", () => {
    const [line, ...rest] = fitParts(["Kuala Lumpur", "Edinburgh"], 40, 440, measure);
    expect(rest).toEqual([]);
    expect(line?.size).toBeLessThan(40);
  });

  it("breaks very long names onto lines that each fit", () => {
    const lines = fitParts(["Newcastle upon Tyne", "Bandar Seri Begawan"], 40, 300, measure);
    expect(lines.map(({ text }) => text)).toEqual(["Newcastle upon Tyne", "Bandar Seri Begawan"]);
    for (const { text, size } of lines) expect(measure(text, size)).toBeLessThanOrEqual(300);
  });

  it("draws nothing for hidden details", () => {
    expect(fitParts([], 40, 300, measure)).toEqual([]);
  });
});
