import { describe, expect, it } from "vitest";
import { PROMPTS } from "../booth/prompts.ts";
import { addDays, dayOn, daysBetween, isDay, isOpenSomewhere } from "./calendar.ts";
import { DAILY_POSES, poseOf } from "./daily-pose.ts";

describe("calendar days", () => {
  it("are the date on the person's own wall", () => {
    expect(dayOn(new Date(2027, 0, 2, 23, 59))).toBe("2027-01-02");
    expect(dayOn(new Date(2027, 11, 31, 0, 0))).toBe("2027-12-31");
  });

  it("count across months, years and clock changes", () => {
    expect(addDays("2027-12-31", 1)).toBe("2028-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
  });

  it.each(["", "2027-1-2", "2027-13-01", "yesterday"])("turn down %s", (text) => {
    expect(isDay(text)).toBe(false);
  });

  it("stay open for today and yesterday, from Kiribati to Baker Island", () => {
    const now = Date.parse("2027-01-10T11:00:00Z");
    const open = [
      "2027-01-07",
      "2027-01-08",
      "2027-01-09",
      "2027-01-10",
      "2027-01-11",
      "2027-01-12",
    ];
    expect(open.map((day) => isOpenSomewhere(day, now))).toEqual([
      false,
      true,
      true,
      true,
      true,
      false,
    ]);
  });
});

describe("the pose of the day", () => {
  it("is known for every date, and only repeats after four weeks", () => {
    const month = DAILY_POSES.map((_, index) => poseOf(addDays("2027-05-01", index)));
    expect(new Set(month).size).toBe(28);
    expect(poseOf("2027-01-29")).toBe(poseOf("2027-01-01"));
    expect(DAILY_POSES).toContain(poseOf("2026-06-01"));
  });

  it("always has words, and never needs a group", () => {
    for (const id of DAILY_POSES) {
      expect(PROMPTS.find((prompt) => prompt.id === id)?.audience).toMatch(/solo|remote/);
    }
  });
});
