/**
 * The twelve papers of the Studio collection, drawn from the same tiles and motifs as the kit they came
 * in. Shapes are SVG paths on the kit's own grid: a tile is 24 units across and a motif sits on its origin.
 */
export interface Shape {
  readonly d: string;
  readonly fill?: Ink;
  readonly stroke?: Ink;
  readonly width?: number;
}

/** One of the paper's own three colours, or a colour of its own. */
export type Ink = "paper" | "ink" | "accent" | `#${string}`;

export interface StudioPaper {
  readonly title: string;
  /** One line for the chooser and for screen readers. */
  readonly description: string;
  readonly paper: string;
  readonly ink: string;
  readonly accent: string;
  /** Repeats over the whole ground. */
  readonly tile: readonly Shape[];
  readonly tileOpacity: number;
  readonly motif: readonly Shape[];
}

const CHERRIES: readonly Shape[] = [
  { d: "M-6 4Q0 1 1 -8L7 5M1 -8Q10 -10 10 -5Q5 -4 1 -8", stroke: "#4c754a", width: 1.6 },
  { d: "M-11 4a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM1 5a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z", fill: "ink" },
];

const DAISY: readonly Shape[] = [
  {
    d: "M1.8 0a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0ZM-1.2 5.2a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0ZM-7.2 5.2a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0ZM-10.2 0a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0ZM-7.2 -5.19a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0ZM-1.21 -5.2a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0Z",
    fill: "ink",
  },
  { d: "M-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z", fill: "#e9aa40" },
];

const BOW: readonly Shape[] = [
  {
    d: "M0 0Q-14 -14 -12 1Q-12 9 0 0Q14 -14 12 1Q12 9 0 0M0 1L-6 10M0 1L6 10",
    fill: "ink",
    stroke: "ink",
    width: 1.8,
  },
];

const HEART: readonly Shape[] = [{ d: "M0 8C-24 -8 -4 -14 0 -5C5 -14 23 -8 0 8", fill: "ink" }];

const MOON: readonly Shape[] = [{ d: "M5 -9A10 10 0 1 0 10 5Q-5 6 5 -9", fill: "ink" }];

const SPARK: readonly Shape[] = [
  { d: "M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11", fill: "ink" },
];

const BOLT: readonly Shape[] = [{ d: "M0 -10L-8 1H-1L-4 11L9 -2H2L6 -10Z", fill: "accent" }];

export const STUDIO_PAPERS = {
  "picnic-club": {
    title: "Picnic Club",
    description: "Strawberry gingham and little cherries",
    paper: "#fff1df",
    ink: "#a91632",
    accent: "#ec7a80",
    tile: [{ d: "M0 0h12v24h-12ZM0 0h24v12h-24Z", fill: "accent" }],
    tileOpacity: 0.28,
    motif: CHERRIES,
  },
  "field-day": {
    title: "Field Day",
    description: "Varsity green with daisies",
    paper: "#174633",
    ink: "#fff3d5",
    accent: "#9abc90",
    tile: [{ d: "M4 0h2v24h-2ZM9 0h5v24h-5Z", fill: "accent" }],
    tileOpacity: 0.19,
    motif: DAISY,
  },
  "salt-air": {
    title: "Salt Air",
    description: "Rolling waves and navy bows",
    paper: "#deeefa",
    ink: "#133467",
    accent: "#638fc5",
    tile: [{ d: "M-2 5Q5 -1 12 5T26 5M-2 17Q5 11 12 17T26 17", stroke: "accent", width: 2 }],
    tileOpacity: 0.45,
    motif: BOW,
  },
  "love-letter": {
    title: "Love Letter",
    description: "Candy stripes and hearts",
    paper: "#fff6ec",
    ink: "#a30d30",
    accent: "#d55161",
    tile: [{ d: "M-6 6L6 -6M0 24L24 0M18 30L30 18", stroke: "accent", width: 6 }],
    tileOpacity: 0.3,
    motif: HEART,
  },
  buttercup: {
    title: "Buttercup",
    description: "Yellow raincoat dots and flowers",
    paper: "#fff1ae",
    ink: "#784225",
    accent: "#e0a74d",
    tile: [
      {
        d: "M3 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM15 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z",
        fill: "accent",
      },
    ],
    tileOpacity: 0.6,
    motif: DAISY,
  },
  "bedtime-club": {
    title: "Bedtime Club",
    description: "Pyjama purple, stars and moons",
    paper: "#332b53",
    ink: "#ffdfad",
    accent: "#aca0df",
    tile: [
      {
        d: "M6 2.04Q6.36 5.64 9.24 6Q6.36 6.36 6 9.96Q5.64 6.36 2.76 6Q5.64 5.64 6 2.04Z",
        fill: "ink",
      },
      { d: "M15.4 17a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z", fill: "accent" },
    ],
    tileOpacity: 0.6,
    motif: MOON,
  },
  "rose-ballet": {
    title: "Rose Ballet",
    description: "Pink roses and satin bows",
    paper: "#f9d6db",
    ink: "#8b3a56",
    accent: "#ffffff",
    tile: [
      {
        d: "M1 6a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM13 18a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z",
        fill: "accent",
      },
      {
        d: "M4 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM16 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z",
        fill: "paper",
      },
    ],
    tileOpacity: 0.85,
    motif: BOW,
  },
  stardust: {
    title: "Stardust",
    description: "A night sky crossed with gold",
    paper: "#101a3d",
    ink: "#ffe0a0",
    accent: "#cda862",
    tile: [
      { d: "M0 0L24 24M0 24L24 0", stroke: "accent", width: 0.8 },
      { d: "M9.8 12a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0Z", fill: "accent" },
    ],
    tileOpacity: 0.39,
    motif: SPARK,
  },
  "honey-bee": {
    title: "Honey Bee",
    description: "Honeycomb and tiny hearts",
    paper: "#fff0c7",
    ink: "#67361a",
    accent: "#e8a22e",
    tile: [{ d: "M0 0H8L16 12L8 24H0M16 12H24", stroke: "accent", width: 1.6 }],
    tileOpacity: 0.6,
    motif: HEART,
  },
  "blue-hour": {
    title: "Blue Hour",
    description: "Pale blue scallops and stars",
    paper: "#b6cce0",
    ink: "#172f53",
    accent: "#faffff",
    tile: [{ d: "M0 24Q0 0 24 0M0 16Q0 0 16 0M0 8Q0 0 8 0", stroke: "accent", width: 2 }],
    tileOpacity: 0.64,
    motif: SPARK,
  },
  "fast-friends": {
    title: "Fast Friends",
    description: "Chequered flag and red lightning",
    paper: "#211f23",
    ink: "#fffbf4",
    accent: "#ff4943",
    tile: [{ d: "M0 0h12v12h-12ZM12 12h12v12h-12Z", fill: "ink" }],
    tileOpacity: 0.34,
    motif: BOLT,
  },
  "oxford-lane": {
    title: "Oxford Lane",
    description: "Green tartan and cream hearts",
    paper: "#1e3933",
    ink: "#ffe5af",
    accent: "#c97451",
    tile: [
      { d: "M0 0h8v24h-8ZM0 0h24v8h-24Z", fill: "accent" },
      { d: "M14 0h1v24h-1ZM0 14h24v1h-24Z", fill: "ink" },
    ],
    tileOpacity: 0.36,
    motif: HEART,
  },
} as const satisfies Readonly<Record<string, StudioPaper>>;
