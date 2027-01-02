/** What Pip and Fig can wear. Both of them get every look, and nothing here is ever for sale. */
export const LOOK_STYLES = ["Soft", "Sport", "Tailored", "Fantasy"] as const;
export type LookStyle = (typeof LOOK_STYLES)[number];

interface LookDetails {
  readonly name: string;
  readonly style: LookStyle;
  /** Finished pictures it takes, all together and in any booth. There are no streaks to keep. */
  readonly after: number;
}

export const LOOKS = {
  studio: { name: "Booth overalls", style: "Tailored", after: 0 },
  campus: { name: "Varsity jacket", style: "Sport", after: 1 },
  berry: { name: "Strawberry dress", style: "Soft", after: 2 },
  sailor: { name: "Sailor suit", style: "Tailored", after: 3 },
  moon: { name: "Starry pyjamas", style: "Soft", after: 4 },
  roam: { name: "Yellow raincoat", style: "Sport", after: 5 },
  racing: { name: "Racing jacket", style: "Sport", after: 6 },
  ballet: { name: "Rose tutu", style: "Fantasy", after: 7 },
  honey: { name: "Honey bee", style: "Fantasy", after: 8 },
  gala: { name: "Blue bow tie", style: "Tailored", after: 9 },
  tweed: { name: "Tweed and cap", style: "Tailored", after: 10 },
  magic: { name: "Midnight cloak", style: "Fantasy", after: 12 },
} as const satisfies Readonly<Record<string, LookDetails>>;

export type LookId = keyof typeof LOOKS;
export const LOOK_IDS = Object.keys(LOOKS) as LookId[];
export const isLook = (id: string): id is LookId => Object.hasOwn(LOOKS, id);

export const earnedBy = (pictures: number): LookId[] =>
  LOOK_IDS.filter((id) => LOOKS[id].after <= pictures);
