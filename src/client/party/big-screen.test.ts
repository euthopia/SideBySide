import { describe, expect, it } from "vitest";
import { nextToOpen, type Showing, turnOver } from "./big-screen.ts";

/** Turns it over so many times with the same strips to choose from. */
function turned(turns: number, pool: readonly string[], places = 2) {
  let state: { showing: Showing; seen: readonly string[] } = {
    showing: Array<null>(places).fill(null),
    seen: [],
  };
  for (let turn = 0; turn < turns; turn++) state = turnOver(state.showing, pool, state.seen);
  return state;
}

describe("the big screen", () => {
  it("opens strips newest first until enough may be shown, and still opens one that arrives later", () => {
    const opened = new Map([
      ["c", true],
      ["b", false],
    ]);
    const next = (ids: readonly string[], most: number) =>
      nextToOpen(
        ids,
        (id) => opened.has(id),
        (id) => opened.get(id) === true,
        most,
      );
    expect(next(["c", "b", "a"], 2)).toBe("a");
    expect(next(["c", "b", "a"], 1)).toBeUndefined();
    expect(next(["new", "c", "b", "a"], 1)).toBe("new");
  });

  it("fills its places first, newest first", () => {
    expect(turned(1, ["c", "b", "a"]).showing).toEqual(["c", null]);
    expect(turned(2, ["c", "b", "a"]).showing).toEqual(["c", "b"]);
  });

  it("then changes one place at a time, and shows everything before anything twice", () => {
    expect(turned(3, ["c", "b", "a"]).showing).toEqual(["a", "b"]);
    expect(turned(4, ["c", "b", "a"]).showing).toEqual(["a", "c"]);
  });

  it("gives a strip that has just arrived the next turn", () => {
    const { showing, seen } = turned(5, ["c", "b", "a"]);
    expect(turnOver(showing, ["new", "c", "b", "a"], seen).showing).toContain("new");
  });

  it("drops what was withdrawn at once, and stays put when there is nothing else", () => {
    const { showing, seen } = turned(2, ["b", "a"]);
    expect(turnOver(showing, ["a"], seen).showing).toEqual([null, "a"]);
    expect(turnOver(showing, ["b", "a"], seen).showing).toEqual(["b", "a"]);
  });
});
