import type { RoomState, Slot } from "../state.ts";

export const EMPTY_SLOT: Slot = {
  kept: null,
  challenger: null,
  challengerVotes: [],
  retakesUsed: 0,
};

export const withSlot = (state: RoomState, index: number, change: Partial<Slot>): RoomState => ({
  ...state,
  slots: state.slots.map((slot, i) => (i === index ? { ...slot, ...change } : slot)),
});
