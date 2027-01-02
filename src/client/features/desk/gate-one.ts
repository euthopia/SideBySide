import { type DailyCount, ROOM_MODE, type RoomStep } from "@shared/ledger/protocol.ts";

/** From the PRD, section 16: enough rooms to judge, then both shares at or above their floor. */
const ROOMS_TO_JUDGE = 500;
const COMPLETION_FLOOR = 0.6;
const SHARING_FLOOR = 0.15;

export interface Measure {
  readonly reached: number;
  readonly outOf: number;
  /** Null while there is nothing to divide by. */
  readonly rate: number | null;
  readonly floor: number;
  readonly passes: boolean;
}

export interface GateOne {
  readonly finishedRooms: number;
  readonly roomsToJudge: number;
  readonly completion: Measure;
  readonly sharing: Measure;
  /** "open" until enough rooms have finished, whatever the shares look like so far. */
  readonly verdict: "open" | "passed" | "missed";
}

export function gateOne(counts: readonly DailyCount[]): GateOne {
  const rooms = (step: RoomStep): number =>
    counts
      .filter(({ name, mode }) => mode === ROOM_MODE && name === step)
      .reduce((total, { count }) => total + count, 0);

  const finishedRooms = rooms("live_finished");
  const completion = measure(finishedRooms, rooms("both_present"), COMPLETION_FLOOR);
  const sharing = measure(rooms("share_sheet_opened"), finishedRooms, SHARING_FLOOR);
  const passes = completion.passes && sharing.passes;
  return {
    finishedRooms,
    roomsToJudge: ROOMS_TO_JUDGE,
    completion,
    sharing,
    verdict: finishedRooms < ROOMS_TO_JUDGE ? "open" : passes ? "passed" : "missed",
  };
}

function measure(reached: number, outOf: number, floor: number): Measure {
  const rate = outOf > 0 ? reached / outOf : null;
  return { reached, outOf, rate, floor, passes: rate !== null && rate >= floor };
}
