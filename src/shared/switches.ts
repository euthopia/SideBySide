/** Extras the owner can turn off without a release. The booth itself has no switch. */
export const SWITCHES = [
  "hearts",
  "days",
  "parties",
  "films",
  "secret-pose",
  "gif",
  "reveal",
  "coach",
  "touch-up",
] as const;
export type SwitchName = (typeof SWITCHES)[number];

/** Answers GET /api/switches. Naming what is off means an extra nobody has touched is on. */
export interface SwitchBoard {
  readonly off: readonly SwitchName[];
}
