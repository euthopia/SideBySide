import type { Day } from "@shared/days/calendar.ts";
import type { DayEntry } from "@shared/days/protocol.ts";

export const DAYS_PER_STRIP = 4;

export interface StripProgress {
  /** Strips earned so far. */
  readonly strips: number;
  /** Days finished towards the next one, 0 to 3. */
  readonly towardsNext: number;
  /** Those days, in date order. */
  readonly current: readonly Day[];
  /** The four days of the newest strip, in date order. Null if there is none, or its photos are gone. */
  readonly latest: readonly Day[] | null;
}

/** Every four finished days make a strip, however many were missed between them. */
export function stripProgress(finished: number, days: readonly DayEntry[]): StripProgress {
  const strips = Math.floor(finished / DAYS_PER_STRIP);
  const last = strips * DAYS_PER_STRIP;
  const numbered = (from: number, to: number) =>
    days
      .filter(({ ordinal }) => ordinal !== null && ordinal > from && ordinal <= to)
      .map(({ day }) => day);
  const latest = numbered(last - DAYS_PER_STRIP, last);
  return {
    strips,
    towardsNext: finished % DAYS_PER_STRIP,
    current: numbered(last, finished),
    latest: latest.length === DAYS_PER_STRIP ? latest : null,
  };
}
