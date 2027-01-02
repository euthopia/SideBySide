/** A calendar date such as "2027-01-02", with no time zone: wherever you are, it is the day you see. */
export type Day = string;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const startOf = (day: Day): number => Date.parse(`${day}T00:00:00Z`);

export const isDay = (text: string): boolean => DAY.test(text) && !Number.isNaN(startOf(text));

/** The date on this person's own calendar. */
export function dayOn(date: Date): Day {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Some time on that day where this person is, for writing it out. */
export const dateOf = (day: Day): Date => new Date(`${day}T12:00`);

export const addDays = (day: Day, days: number): Day =>
  new Date(startOf(day) + days * DAY_MS).toISOString().slice(0, 10);

/** Whole days from one date to another, unaffected by clock changes. */
export const daysBetween = (from: Day, to: Day): number => (startOf(to) - startOf(from)) / DAY_MS;

/**
 * Whether a half may still be added for a date. Today and yesterday stay open, in every time zone:
 * somewhere on Earth it is already tomorrow, and somewhere else it is still the day before.
 */
export function isOpenSomewhere(day: Day, now: number): boolean {
  const age = daysBetween(day, new Date(now).toISOString().slice(0, 10));
  return age >= -1 && age <= 2;
}
