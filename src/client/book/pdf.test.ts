import { describe, expect, it } from "vitest";
import { pdfOf } from "./pdf.ts";

const jpeg = (text: string) => new Blob([text], { type: "image/jpeg" });
const page = (text: string) => ({ jpeg: jpeg(text), width: 100, height: 200 });

describe("a PDF of pictures", () => {
  it("has a page for each, at the size of the paper", async () => {
    const pdf = await pdfOf([page("one"), page("two")], { title: "Mia", width: 210, height: 297 });
    const text = await pdf.text();
    expect(text.startsWith("%PDF-1.")).toBe(true);
    expect(text).toContain("/Count 2");
    expect(text.match(/\/MediaBox \[0 0 595\.28 841\.89\]/g)).toHaveLength(2);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  });

  it("says truthfully where everything in it is", async () => {
    const pdf = await pdfOf([page("first picture"), page("zwölf")], {
      title: "Zoë’s 生日",
      width: 210,
      height: 297,
    });
    const bytes = new Uint8Array(await pdf.arrayBuffer());
    const latin = [...bytes].map((byte) => String.fromCharCode(byte)).join("");
    const offsets = [...latin.matchAll(/^(\d{10}) 00000 n /gm)].map(([, at]) => Number(at));
    expect(offsets.length).toBeGreaterThan(5);
    for (const [index, at] of offsets.entries()) {
      expect(latin.slice(at, at + 12)).toMatch(new RegExp(`^${index + 1} 0 obj`));
    }
    const start = Number(latin.match(/startxref\n(\d+)/)?.[1]);
    expect(latin.slice(start, start + 4)).toBe("xref");
  });
});
