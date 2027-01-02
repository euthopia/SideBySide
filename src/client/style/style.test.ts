import { afterEach, describe, expect, it } from "vitest";
import { chosenStyle, linkToStyle, soloPath, styleFrom, styleInSearch } from "./chosen-style.ts";
import { favouriteStyles } from "./favourite-styles.ts";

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

  it("goes along to another phone in the one-phone booth's address", () => {
    const { search } = new URL(soloPath(style), "https://example.test");
    expect(styleInSearch(search)).toEqual(style);
    expect(styleInSearch("?film=gone&paper=red-thread")).toBeNull();
    expect(soloPath(null)).toBe("/solo");
  });

  it("can be kept as a favourite, and let go again", () => {
    const other = { film: "picnic", frame: "stardust" } as const;
    favouriteStyles.toggle(style);
    favouriteStyles.toggle(other);
    expect(favouriteStyles.get()).toEqual([other, style]);
    favouriteStyles.toggle(style);
    expect(favouriteStyles.get()).toEqual([other]);
  });
});
