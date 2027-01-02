import { describe, expect, it } from "vitest";
import { arrange, EMPTY_TABLE, type Table, type TableEvent } from "./table.ts";

const play = (...events: TableEvent[]): Table => events.reduce(arrange, EMPTY_TABLE);
const BEE = { type: "add", art: "bee", x: 0.5, y: 0.2 } as const;

describe("a table of stickers", () => {
  it("lays new ones on top and keeps each where it was put", () => {
    const { stickers } = play(BEE, { ...BEE, art: "cake", y: 0.8 });
    expect(stickers.map(({ art, y }) => [art, y])).toEqual([
      ["bee", 0.2],
      ["cake", 0.8],
    ]);
  });

  it("undoes a whole drag in one step, and a removal too", () => {
    const moved = play(
      BEE,
      { type: "begin" },
      { type: "change", id: 1, to: { x: 0.6 } },
      { type: "change", id: 1, to: { x: 0.9 } },
      { type: "remove", id: 1 },
    );
    expect(moved.stickers).toEqual([]);
    const back = arrange(moved, { type: "undo" });
    expect(back.stickers[0]?.x).toBe(0.9);
    expect(arrange(back, { type: "undo" }).stickers[0]?.x).toBe(0.5);
  });

  it("never loses one off the edge, or makes it too small to hold", () => {
    const { stickers } = play(BEE, {
      type: "change",
      id: 1,
      to: { x: 4, y: -1, size: 0, turn: -90 },
    });
    expect(stickers[0]).toMatchObject({ x: 1, y: 0, size: 0.08, turn: 270 });
  });

  it("has nothing to undo at the start", () => {
    expect(arrange(EMPTY_TABLE, { type: "undo" })).toBe(EMPTY_TABLE);
  });
});
