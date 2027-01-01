import type { Day } from "@shared/days/calendar.ts";

/** A date with no zone, read as noon so that no zone can move it to another day. */
const noonOn = (day: Day): Date => new Date(`${day}T12:00:00`);

export const formatDay = (day: Day): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(noonOn(day));

/** "1 January 2027", or "1–4 January 2027" for several. */
export function formatPrintDays(days: readonly Day[]): string {
  const [first] = days;
  const last = days.at(-1);
  const format = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" });
  if (!first || !last) return "";
  return first === last
    ? format.format(noonOn(first))
    : format.formatRange(noonOn(first), noonOn(last));
}
