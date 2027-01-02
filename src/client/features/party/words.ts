/** Where somebody who already has a party goes to plan the next one. */
export const PLAN_ANOTHER = "?new";

export const LONGEST_TITLE = 32;
export const LONGEST_WISH = 200;

const counted = (count: number, one: string): string => `${count} ${one}${count === 1 ? "" : "s"}`;

export const countStrips = (strips: number): string => counted(strips, "strip");

/** "12 strips from 7 guests" */
export const countContributions = (strips: number, guests: number): string =>
  `${countStrips(strips)} from ${counted(guests, "guest")}`;
