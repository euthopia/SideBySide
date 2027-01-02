import { afterEach, describe, expect, it } from "vitest";
import { chosenStyle, linkToStyle, styleFrom } from "./chosen-style.ts";

afterEach(() => localStorage.clear());

describe("a style", () => {
  const style = { film: "silver-kiss", frame: "red-thread" } as const;

  it("survives being sent as a link", () => {
    const [, , film = "", frame = ""] = new URL(linkToStyle(style)).pathname.split("/");
    expect(styleFrom(film, frame)).toEqual(style);
  });

  it("is nothing when the address is made up", () => {
    expect(styleFrom("silver-kiss", "gold")).toBeNull();
    expect(styleFrom("", "")).toBeNull();
  });

  it("is remembered for the next strip, and damaged memory is forgotten", () => {
    expect(chosenStyle.get()).toBeNull();
    chosenStyle.set(style);
    expect(chosenStyle.get()).toEqual(style);
    localStorage.setItem("side-by-side.style", '{"film":"gone"}');
    expect(chosenStyle.get()).toBeNull();
  });
});
