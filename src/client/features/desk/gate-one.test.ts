import type { DailyCount } from "@shared/ledger/protocol.ts";
import { describe, expect, it } from "vitest";
import { gateOne } from "./gate-one.ts";

const counted = (present: number, finished: number, shared: number): DailyCount[] => [
  { day: "2027-01-02", name: "both_present", mode: "room", count: present },
  { day: "2027-01-02", name: "live_finished", mode: "room", count: finished - 1 },
  { day: "2027-01-03", name: "live_finished", mode: "room", count: 1 },
  { day: "2027-01-03", name: "share_sheet_opened", mode: "room", count: shared },
];

describe("Gate 1", () => {
  it("judges the PRD's own example: enough finishes, weak sharing", () => {
    const gate = gateOne(counted(1000, 640, 80));
    expect(gate.completion).toMatchObject({ rate: 0.64, passes: true });
    expect(gate.sharing).toMatchObject({ rate: 0.125, passes: false });
    expect(gate.verdict).toBe("missed");
  });

  it("passes at exactly 60% and 15%", () => {
    expect(gateOne(counted(1000, 600, 90)).verdict).toBe("passed");
  });

  it("stays open below 500 finished rooms, however good they look", () => {
    expect(gateOne(counted(499, 499, 499)).verdict).toBe("open");
  });

  it("has nothing to say about an empty ledger, and ignores counts of phones", () => {
    const phones = [{ day: "2027-01-02", name: "live_finished", mode: "live", count: 900 }];
    for (const counts of [[], phones]) {
      expect(gateOne(counts)).toMatchObject({ finishedRooms: 0, verdict: "open" });
      expect(gateOne(counts).completion.rate).toBeNull();
    }
  });
});
