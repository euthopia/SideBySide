/** What the owner can read, at GET /api/admin/ledger. */

export interface DailyCount {
  /** In UTC, such as 2027-01-02. */
  readonly day: string;
  readonly name: string;
  readonly mode: string;
  readonly count: number;
}

export interface FiledReport {
  readonly id: number;
  readonly filedAt: number;
  readonly reason: string;
  readonly details: string;
  readonly contact: string;
  readonly invite: string;
}

export interface LedgerSummary {
  readonly counts: readonly DailyCount[];
  readonly reports: readonly FiledReport[];
}

/**
 * Steps counted once for a whole live room, however many phones report them. Only the server can
 * count in this mode, so these totals are rooms and never devices.
 */
export const ROOM_MODE = "room";
export const ROOM_STEPS = ["both_present", "live_finished", "saved", "share_sheet_opened"] as const;
export type RoomStep = (typeof ROOM_STEPS)[number];

/** A step is counted only after this one, so nobody who gave up is missing from the total. */
export const STEP_BEFORE: Readonly<Record<RoomStep, RoomStep | null>> = {
  both_present: null,
  live_finished: "both_present",
  saved: "live_finished",
  share_sheet_opened: "live_finished",
};
