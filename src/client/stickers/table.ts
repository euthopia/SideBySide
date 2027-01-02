import type { ArtId } from "./art.ts";

/** One sticker on a picture. Places and sizes are fractions of the picture, so any size of it works. */
export interface Sticker {
  readonly id: number;
  readonly art: ArtId;
  /** Its centre. */
  readonly x: number;
  readonly y: number;
  /** How wide it is, as a part of the picture's width. */
  readonly size: number;
  /** In degrees, clockwise. */
  readonly turn: number;
}

export interface Table {
  readonly stickers: readonly Sticker[];
  /** What it looked like before each step, newest last. */
  readonly past: readonly (readonly Sticker[])[];
  readonly lastId: number;
}

export type TableEvent =
  | { readonly type: "add"; readonly art: ArtId; readonly x: number; readonly y: number }
  /** Begins a step that can be undone as a whole, however many changes it takes. */
  | { readonly type: "begin" }
  | { readonly type: "change"; readonly id: number; readonly to: Partial<Omit<Sticker, "id">> }
  | { readonly type: "remove"; readonly id: number }
  | { readonly type: "undo" };

export const EMPTY_TABLE: Table = { stickers: [], past: [], lastId: 0 };

export const NEW_SIZE = 0.34;
const SMALLEST = 0.08;
const LARGEST = 1.2;

const between = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

export function arrange(table: Table, event: TableEvent): Table {
  const { stickers, past, lastId } = table;
  const remembered = { ...table, past: [...past, stickers] };
  switch (event.type) {
    case "add": {
      const { art, x, y } = event;
      const id = lastId + 1;
      const added: Sticker = { id, art, x, y, size: NEW_SIZE, turn: 0 };
      return { ...remembered, stickers: [...stickers, added], lastId: id };
    }
    case "begin":
      return remembered;
    case "change":
      return {
        ...table,
        stickers: stickers.map((sticker) => {
          if (sticker.id !== event.id) return sticker;
          const { x, y, size, turn, art } = { ...sticker, ...event.to };
          // Its middle stays on the picture, so nobody loses one over the edge.
          return {
            id: sticker.id,
            art,
            x: between(x, 0, 1),
            y: between(y, 0, 1),
            size: between(size, SMALLEST, LARGEST),
            turn: ((turn % 360) + 360) % 360,
          };
        }),
      };
    case "remove":
      return { ...remembered, stickers: stickers.filter(({ id }) => id !== event.id) };
    case "undo": {
      const before = past.at(-1);
      return before ? { ...table, stickers: before, past: past.slice(0, -1) } : table;
    }
  }
}
