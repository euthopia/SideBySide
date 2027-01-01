import type { DayEntry } from "@shared/days/protocol.ts";
import { beforeEach, describe, expect, it } from "vitest";
import { dailyReminder } from "./reminder.ts";
import { rememberDuo, savedDuos } from "./saved-duos.ts";
import { stripProgress } from "./strips.ts";

const finishedOn = (day: string, ordinal: number): DayEntry => ({
  day,
  left: true,
  right: true,
  ordinal,
});

describe("progress towards a strip", () => {
  it("starts with nothing", () => {
    expect(stripProgress(0, [])).toEqual({ strips: 0, towardsNext: 0, current: [], latest: null });
  });

  it("prints the newest four in date order, whatever order they were finished in", () => {
    const days = [
      finishedOn("2027-01-05", 1),
      finishedOn("2027-01-06", 3),
      finishedOn("2027-01-07", 2),
      finishedOn("2027-01-20", 4),
      finishedOn("2027-01-21", 5),
      { day: "2027-01-22", left: true, right: false, ordinal: null },
    ];
    expect(stripProgress(5, days)).toEqual({
      strips: 1,
      towardsNext: 1,
      current: ["2027-01-21"],
      latest: ["2027-01-05", "2027-01-06", "2027-01-07", "2027-01-20"],
    });
  });

  it("still counts a strip whose photos have gone", () => {
    expect(stripProgress(9, [finishedOn("2027-03-01", 9)])).toEqual({
      strips: 2,
      towardsNext: 1,
      current: ["2027-03-01"],
      latest: null,
    });
  });
});

describe("the daily reminder", () => {
  it("is a calendar entry at a local time, every day, without any secret in it", async () => {
    const file = dailyReminder({
      id: "duo",
      firstDay: "2027-01-02",
      time: "20:30",
      title: "Day by Day, with Mina; Theo",
      url: "https://example.test/days/duo",
    });
    const text = await file.text();
    expect(text).toContain("DTSTART:20270102T203000\r\n");
    expect(text).toContain("RRULE:FREQ=DAILY");
    expect(text).toContain("SUMMARY:Day by Day\\, with Mina\\; Theo");
    expect(text).not.toContain("#");
  });
});

describe("remembered duos", () => {
  beforeEach(() => localStorage.clear());

  it("keep what changes, and ignore ones this device has given up", () => {
    savedDuos.save({ id: "a", key: "k", secret: "s", stripsSeen: 0, mayShare: false });
    rememberDuo("a", { stripsSeen: 2 });
    rememberDuo("gone", { stripsSeen: 2 });
    expect(savedDuos.all()).toEqual([
      { id: "a", key: "k", secret: "s", stripsSeen: 2, mayShare: false },
    ]);
  });
});
