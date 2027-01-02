import type { Day } from "@shared/days/calendar.ts";
import type { Month } from "../../days/index.ts";

/** A date with no zone, read as noon so that no zone can move it to another day. */
const noonOn = (day: Day): Date => new Date(`${day}T12:00:00`);

export const formatDay = (day: Day): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(noonOn(day));

export const formatMonth = (month: Month): string =>
  new Intl.DateTimeFormat("en-GB", { month: "long" }).format(noonOn(`${month}-01`));

/** Monday first, as on the calendar. 4 January 2027 is a Monday. */
export const WEEKDAYS = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(2027, 0, 4 + index, 12);
  const name = (weekday: "narrow" | "long") =>
    new Intl.DateTimeFormat("en-GB", { weekday }).format(date);
  return { short: name("narrow"), long: name("long") };
});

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
