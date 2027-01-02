import { describe, expect, it } from "vitest";
import { monthBefore, weeksOf } from "./month.ts";

describe("a month on the wall", () => {
  it("starts on a Monday and holds every day once", () => {
    const weeks = weeksOf("2027-01");
    // 1 January 2027 is a Friday.
    expect(weeks[0]).toEqual([null, null, null, null, "2027-01-01", "2027-01-02", "2027-01-03"]);
    const days = weeks.flat().filter((day) => day !== null);
    expect(days).toHaveLength(31);
    expect(days.at(-1)).toBe("2027-01-31");
  });

  it("fits February into exactly four weeks when it can, and spans six when it must", () => {
    expect(weeksOf("2027-02")).toHaveLength(4);
    expect(weeksOf("2027-05")).toHaveLength(6);
  });

  it("goes back across a new year", () => {
    expect(monthBefore("2027-01")).toBe("2026-12");
  });
});
