import { addDays, type Day } from "@shared/days/calendar.ts";

/** "2027-01", the part of a date every day of a month has in common. */
export type Month = string;

export const monthOf = (day: Day): Month => day.slice(0, 7);

export const monthBefore = (month: Month): Month => monthOf(addDays(`${month}-01`, -1));

/**
 * A month as a wall calendar: whole weeks from Monday to Sunday, with null where the page belongs to
 * another month.
 */
export function weeksOf(month: Month): (Day | null)[][] {
  const first: Day = `${month}-01`;
  // getUTCDay counts from Sunday.
  const blanks = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const weeks: (Day | null)[][] = [];
  for (let start = addDays(first, -blanks); monthOf(start) <= month; start = addDays(start, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => {
        const day = addDays(start, index);
        return monthOf(day) === month ? day : null;
      }),
    );
  }
  return weeks;
}
