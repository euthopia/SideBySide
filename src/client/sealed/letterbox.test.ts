import { describe, expect, it } from "vitest";
import { newLetterbox, openLetter, sealLetter } from "./letterbox.ts";

const bytes = (...values: number[]) => new Uint8Array(values).buffer;
/** Two buffers always look alike to `toEqual`, so what is in them is compared instead. */
const valuesIn = (buffer: ArrayBuffer) => [...new Uint8Array(buffer)];

describe("a letterbox", () => {
  it("takes letters from anyone, and opens only for whoever has its key", async () => {
    const { address, key } = await newLetterbox();
    const letter = await (await sealLetter(bytes(1, 2, 3), address)).arrayBuffer();
    expect(valuesIn(await openLetter(letter, key))).toEqual([1, 2, 3]);
    const other = await newLetterbox();
    await expect(openLetter(letter, other.key)).rejects.toThrow();
  });

  it("gives its address and key in characters that travel safely", async () => {
    const { address, key } = await newLetterbox();
    for (const text of [address, key]) expect(text).toMatch(/^[\w-]+$/);
    expect(address).not.toContain(key);
  });

  it("never makes the same letter twice, and refuses an altered one", async () => {
    const { address, key } = await newLetterbox();
    const [first, second] = await Promise.all([
      sealLetter(bytes(5), address),
      sealLetter(bytes(5), address),
    ]);
    expect(valuesIn(await first.arrayBuffer())).not.toEqual(valuesIn(await second.arrayBuffer()));
    for (const at of [3, 70, 80]) {
      const altered = new Uint8Array(await first.arrayBuffer());
      altered[at] = (altered[at] ?? 0) ^ 1;
      await expect(openLetter(altered.buffer, key)).rejects.toThrow();
    }
  });

  it("can’t be opened by the one who posted", async () => {
    const { address } = await newLetterbox();
    const letter = await (await sealLetter(bytes(9), address)).arrayBuffer();
    await expect(openLetter(letter, address)).rejects.toThrow();
  });
});
