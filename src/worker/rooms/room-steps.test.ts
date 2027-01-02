import { evictDurableObject, runInDurableObject } from "cloudflare:test";
import { ROOM_MODE, type RoomStep } from "@shared/ledger/protocol.ts";
import type { RoomCredentials } from "@shared/room/protocol.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ledgerObject, roomObject } from "../objects.ts";
import { bearer, createRoom, post } from "../testing/api.ts";
import { type Couple, seatCouple } from "../testing/phone.ts";
import type { RoomRecord } from "./room-store.ts";

const report = ({ roomId, seatKey }: RoomCredentials, step: RoomStep) =>
  post(`/api/rooms/${roomId}/steps`, { step }, bearer(seatKey));

const totals = async (): Promise<Record<string, number>> => {
  const { counts } = await ledgerObject().summary();
  const inRooms = counts.filter(({ mode }) => mode === ROOM_MODE);
  return Object.fromEntries(inRooms.map(({ name, count }) => [name, count]));
};
/** Counting happens after the answer, so a few turns of the clock pass before it shows. */
const expectTotals = (expected: Record<string, number>) =>
  vi.waitFor(async () => expect(await totals()).toEqual(expected));

/** Long enough for a wrong count to have arrived. */
async function expectNothingCounted(): Promise<void> {
  await scheduler.wait(100);
  expect(await totals()).toEqual({});
}

afterEach(() =>
  runInDurableObject(ledgerObject(), (_ledger, { storage }) => {
    storage.sql.exec("DELETE FROM daily_counts");
  }),
);

/** Jumps to a finished strip, saved the way a release before the video would have saved it. */
async function finish({ hostKeys: { roomId } }: Couple): Promise<void> {
  await runInDurableObject(roomObject(roomId), (_room, { storage }) => {
    const record = storage.kv.get<RoomRecord>("room");
    if (!record) throw new Error("The room is gone");
    const { reveal: _reveal, ...sharing } = record.state.sharing;
    const { film: _film, strength: _strength, ...look } = record.state.look;
    const { secret: _secret, ...earlier } = record.state;
    const state = { ...earlier, phase: "finished", sharing, look };
    storage.kv.put("room", { ...record, state });
  });
  await evictDurableObject(roomObject(roomId));
}

describe("steps of a live room", () => {
  it("count once, whichever phone reports them and however often", async () => {
    const couple = await seatCouple();
    const { hostKeys, guestKeys } = couple;
    await report(hostKeys, "both_present");
    await report(guestKeys, "both_present");
    await finish(couple);
    for (const step of ["live_finished", "saved", "share_sheet_opened"] as const) {
      await report(guestKeys, step);
      await report(hostKeys, step);
    }
    await expectTotals({ both_present: 1, live_finished: 1, saved: 1, share_sheet_opened: 1 });
  });

  it("leave out a room that only agreed to counting at the end", async () => {
    const couple = await seatCouple();
    await finish(couple);
    expect((await report(couple.hostKeys, "live_finished")).status).toBe(202);
    await report(couple.hostKeys, "saved");
    await expectNothingCounted();
  });

  it("count only what has happened, for someone in the room", async () => {
    const alone = await createRoom();
    await report(alone, "both_present");
    const { hostKeys } = await seatCouple();
    await report(hostKeys, "live_finished");
    expect((await report({ ...hostKeys, seatKey: "wrong" }, "both_present")).status).toBe(401);
    await expectNothingCounted();
  });
});

describe("a room from an earlier release", () => {
  it("learns about new kinds of sharing, film, strength and Secret Pose", async () => {
    const couple = await seatCouple();
    await finish(couple);
    const state = await runInDurableObject(
      roomObject(couple.hostKeys.roomId),
      async (_room, { storage }) => {
        const { RoomStore } = await import("./room-store.ts");
        return new RoomStore(storage).record?.state;
      },
    );
    expect(state?.sharing.reveal).toEqual({ status: "private" });
    expect(state?.look).toMatchObject({ film: "original", strength: "full" });
    expect(state?.secret).toBe(false);
  });
});
