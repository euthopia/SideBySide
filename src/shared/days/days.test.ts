import { describe, expect, it } from "vitest";
import { PROMPTS } from "../booth/prompts.ts";
import { addDays, dayOn, daysBetween, isDay, isOpenSomewhere } from "./calendar.ts";
import { DAILY_MOMENTS, DAILY_POSES, poseOf } from "./daily-pose.ts";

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

describe("what a day asks for", () => {
  const from = (first: string, count: number) =>
    Array.from({ length: count }, (_, index) => poseOf(addDays(first, index)));

  it("takes turns between a moment and a pose, and goes through all of them", () => {
    const asked = from("2027-01-05", 56);
    const isMoment = asked.map((id) => (DAILY_MOMENTS as readonly string[]).includes(id));
    expect(isMoment).toEqual(asked.map((_, index) => index % 2 === 0));
    expect(new Set(asked).size).toBe(DAILY_MOMENTS.length + DAILY_POSES.length);
    expect(asked.slice(0, 48).length).toBe(new Set(asked.slice(0, 48)).size);
  });

  it("never changes for the days people had already taken", () => {
    expect(from("2027-01-01", 4)).toEqual([
      "half-a-heart",
      "childhood-grin",
      "past-the-lens",
      "high-five-the-line",
    ]);
    expect(DAILY_POSES).toContain(poseOf("2026-06-01"));
  });

  it("always has words, and never needs a group", () => {
    for (const id of [...DAILY_POSES, ...DAILY_MOMENTS]) {
      expect(PROMPTS.find((prompt) => prompt.id === id)?.audience).toMatch(/solo|remote|moment/);
    }
  });
});
