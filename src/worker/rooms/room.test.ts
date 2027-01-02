import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { CLOSE_CODES, MAX_PREVIEW_BYTES, ROOM_LIFETIME_MS } from "@shared/room/protocol.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { roomObject } from "../objects.ts";
import {
  createRoom,
  getStill,
  jpegOf,
  knock,
  knockForKey,
  lookup,
  putStill,
} from "../testing/api.ts";
import { type Couple, exposeShot, Phone, seatCouple, startShooting } from "../testing/phone.ts";

/** Moves the clock on, then lets the room's alarm notice. */
async function afterWaiting(ms: number, roomId: string): Promise<void> {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + ms });
  await runDurableObjectAlarm(roomObject(roomId));
}

const storedRows = (roomId: string) =>
  runInDurableObject(roomObject(roomId), async (_room, { storage }) => ({
    keys: [...storage.kv.list()].length,
    tables: storage.sql
      .exec<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE name NOT LIKE '\\_%' ESCAPE '\\'",
      )
      .toArray(),
    alarm: await storage.getAlarm(),
  }));

afterEach(() => vi.useRealTimers());

describe("coming in", () => {
  it("seats both people once the host admits the knock", async () => {
    const { host, guest } = await seatCouple();
    expect(guest.messages[0]).toEqual({ type: "knocking", hostHere: true });
    for (const phone of [host, guest]) {
      await phone.sees(
        ({ people }) =>
          people.host?.name === "Mina" &&
          people.guest?.name === "Theo" &&
          people.host.connected &&
          people.guest.connected,
      );
    }
    expect(await host.hears("room")).toMatchObject({ seat: "host" });
    expect(await guest.hears("room")).toMatchObject({ seat: "guest" });
  });

  it("never sends secrets to either phone", async () => {
    const { host, guest, hostKeys, guestKeys, inviteKey } = await seatCouple();
    const everything = JSON.stringify([host.messages, guest.messages]);
    for (const secret of [hostKeys.seatKey, guestKeys.seatKey, inviteKey]) {
      expect(everything).not.toContain(secret);
    }
  });

  it("closes a socket with the wrong key, or that does not say hello first", async () => {
    const { roomId } = await createRoom();
    const wrongKey = await Phone.join({ roomId, seatKey: "wrong" });
    await wrongKey.isClosedWith(CLOSE_CODES.unauthorized);
    const rude = await Phone.dial(roomId);
    rude.say({ type: "clock", sentAt: 1 });
    await rude.isClosedWith(CLOSE_CODES.unauthorized);
  });

  it("closes a socket that stays silent for 10 s", async () => {
    const { roomId } = await createRoom();
    const silent = await Phone.dial(roomId);
    await afterWaiting(9_000, roomId);
    expect(silent.closeCode).toBeNull();
    await afterWaiting(1_500, roomId);
    // Nothing was wrong with its key. A phone put to sleep while connecting looks just like this.
    await silent.isClosedWith(CLOSE_CODES.saidNothing);
  });

  it("turns someone away for good", async () => {
    const room = await createRoom();
    const host = await Phone.join(room);
    const credentials = await knockForKey(room.inviteKey);
    const guest = await Phone.join(credentials);
    await guest.hears("knocking");
    const state = await host.sees(({ knock }) => knock !== null);
    host.do({ type: "turn-away", knockId: state.knock?.id ?? "" });
    await guest.isClosedWith(CLOSE_CODES.turnedAway);
    expect(guest.messages).toEqual([{ type: "knocking", hostHere: true }]);
    await host.sees(({ knock }) => knock === null);
    const again = await Phone.join(credentials);
    await again.isClosedWith(CLOSE_CODES.turnedAway);
  });

  it("withdraws a knock whose owner stays away for 20 s", async () => {
    const room = await createRoom();
    const host = await Phone.join(room);
    await knockForKey(room.inviteKey);
    await host.sees(({ knock }) => knock !== null);
    await afterWaiting(21_000, room.roomId);
    await host.sees(({ knock }) => knock === null);
    expect((await knock(room.inviteKey)).status).toBe(200);
  });

  it("keeps the knock of someone who comes back in time", async () => {
    const room = await createRoom();
    const host = await Phone.join(room);
    const credentials = await knockForKey(room.inviteKey);
    const first = await Phone.join(credentials);
    await first.hears("knocking");
    first.hangUp();
    const second = await Phone.join(credentials);
    await second.hears("knocking");
    await afterWaiting(60_000, room.roomId);
    expect((await host.sees(() => true)).knock).not.toBeNull();
  });

  it("gives an admitted guest who was briefly away their seat on return", async () => {
    const room = await createRoom();
    const host = await Phone.join(room);
    const credentials = await knockForKey(room.inviteKey);
    const state = await host.sees(({ knock }) => knock !== null);
    host.do({ type: "admit", knockId: state.knock?.id ?? "" });
    await host.sees(({ people }) => people.guest?.connected === false);
    const guest = await Phone.join(credentials);
    expect(await guest.hears("room")).toMatchObject({ seat: "guest" });
  });
});

describe("connections", () => {
  it("moves a seat to its newest socket without the partner noticing", async () => {
    const { host, guest, guestKeys } = await seatCouple();
    const states = host.messages.length;
    const newTab = await Phone.join(guestKeys);
    await guest.isClosedWith(CLOSE_CODES.replaced);
    await newTab.sees(({ people }) => people.guest?.connected === true);
    newTab.say({ type: "signal", data: "still here" });
    await host.hears("signal");
    expect(host.messages.slice(states).filter(({ type }) => type === "room")).toEqual([]);
  });

  it("tells the partner when someone drops and returns", async () => {
    const { host, guest, guestKeys } = await seatCouple();
    guest.hangUp();
    await host.sees(({ people }) => people.guest?.connected === false);
    await Phone.join(guestKeys);
    await host.sees(({ people }) => people.guest?.connected === true);
  });

  it("relays signals and previews to the partner only", async () => {
    const { host, guest } = await seatCouple();
    host.say({ type: "signal", data: { sdp: "offer" } });
    expect(await guest.hears("signal")).toEqual({ type: "signal", data: { sdp: "offer" } });
    guest.sendRaw(new ArrayBuffer(MAX_PREVIEW_BYTES + 1));
    guest.sendRaw(jpegOf(7).buffer);
    await vi.waitFor(() => expect(host.previews).toHaveLength(1));
    expect(new Uint8Array(host.previews[0] ?? new ArrayBuffer())).toEqual(jpegOf(7));
    expect(guest.previews).toHaveLength(0);
    expect(host.messages.some(({ type }) => type === "signal")).toBe(false);
  });

  it("tells someone at the door whether the host is here, and when the host closes the booth", async () => {
    const room = await createRoom();
    const guest = await Phone.join(await knockForKey(room.inviteKey));
    expect(await guest.hears("knocking")).toEqual({ type: "knocking", hostHere: false });
    const host = await Phone.join(room);
    const latest = () => guest.messages.at(-1);
    await vi.waitFor(() => expect(latest()).toEqual({ type: "knocking", hostHere: true }));
    const again = await Phone.join(room);
    await again.hears("room");
    again.hangUp();
    await vi.waitFor(() => expect(latest()).toEqual({ type: "knocking", hostHere: false }));
    expect(host.closeCode).toBe(CLOSE_CODES.replaced);
    (await Phone.join(room)).do({ type: "leave" });
    await guest.isClosedWith(CLOSE_CODES.partnerLeft);
  });

  it("relays nothing from someone still at the door", async () => {
    const room = await createRoom();
    const host = await Phone.join(room);
    const guest = await Phone.join(await knockForKey(room.inviteKey));
    await guest.hears("knocking");
    guest.say({ type: "signal", data: "let me in" });
    guest.sendRaw(jpegOf(1).buffer);
    guest.do({ type: "leave" });
    await guest.isClosedWith(CLOSE_CODES.turnedAway);
    await host.sees(({ knock }) => knock === null);
    expect(host.previews).toHaveLength(0);
    expect(host.messages.every(({ type }) => type === "room")).toBe(true);
  });

  it("answers ping and clock", async () => {
    const host = await Phone.join(await createRoom());
    await host.hears("room");
    host.sendRaw("ping");
    await vi.waitFor(() => expect(host.texts).toEqual(["pong"]));
    host.say({ type: "clock", sentAt: 42 });
    const clock = await host.hears("clock");
    expect(clock.sentAt).toBe(42);
    expect(Math.abs(clock.serverTime - Date.now())).toBeLessThan(1_000);
  });

  it("closes on messages it cannot understand", async () => {
    for (const nonsense of ["{", '{"type":"dance"}', `"${"x".repeat(70_000)}"`]) {
      const host = await Phone.join(await createRoom());
      await host.hears("room");
      host.sendRaw(nonsense);
      await host.isClosedWith(CLOSE_CODES.protocolError);
    }
  });

  it("explains a refused command to the person who sent it", async () => {
    const { host, guest } = await seatCouple();
    guest.do({ type: "start" });
    expect(await guest.hears("rejected")).toEqual({
      type: "rejected",
      command: "start",
      reason: "not-allowed",
    });
    expect(host.messages.some(({ type }) => type === "rejected")).toBe(false);
  });
});

describe("a session", () => {
  async function shootAll(couple: Couple, firstShot: string): Promise<string[]> {
    const takes = [firstShot];
    for (let slot = 0; slot < 4; slot++) {
      await exposeShot(couple, takes[slot] ?? "");
      const next = couple.host.room?.shot?.id;
      if (next) takes.push(next);
    }
    return takes;
  }

  it("goes from four shots to a strip both approved", async () => {
    const couple = await seatCouple();
    const { host, guest, hostKeys, guestKeys } = couple;
    const takes = await shootAll(couple, await startShooting(couple));
    expect(takes).toHaveLength(4);
    await host.sees(({ phase }) => phase === "review");

    for (const takeId of takes) {
      await putStill(hostKeys, takeId, jpegOf(1));
      await putStill(guestKeys, takeId, jpegOf(2));
      for (const phone of [host, guest]) phone.do({ type: "confirm-delivery", takeId });
    }
    await host.sees(({ slots }) => slots.every(({ kept }) => kept?.delivered.length === 2));

    host.do({ type: "continue-to-decorate" });
    host.do({ type: "set-frame", frame: "red-thread" });
    const { compositionRevision } = await guest.sees(({ look }) => look.frame === "red-thread");
    for (const phone of [host, guest]) {
      phone.do({ type: "approve-composition", compositionRevision });
    }
    const [hostView, guestView] = await Promise.all(
      [host, guest].map((phone) => phone.sees(({ phase }) => phase === "finished")),
    );
    expect(hostView?.revealAt).toBeGreaterThan(Date.now() - 1_000);
    expect(guestView).toEqual(hostView);
  });

  it("survives eviction halfway through a shot", async () => {
    const couple = await seatCouple();
    const { host, guest, roomId } = couple;
    const shotId = await startShooting(couple);
    host.do({ type: "acknowledge-shot", shotId });
    const before = await guest.sees(({ shot }) => shot?.acknowledged.length === 1);

    await evictDurableObject(roomObject(roomId));

    guest.do({ type: "acknowledge-shot", shotId });
    const after = await host.sees(({ shot }) => shot?.fireAt !== null);
    expect(after.revision).toBe(before.revision + 1);
    await exposeShot(couple, shotId);
    expect(host.room?.slots[0]?.kept?.id).toBe(shotId);
  });

  it("notices on return that sockets were lost while it was evicted", async () => {
    const { roomId, hostKeys } = await seatCouple();
    await evictDurableObject(roomObject(roomId), { webSockets: "close" });
    const host = await Phone.join(hostKeys);
    await host.sees(
      ({ people }) => people.host?.connected === true && people.guest?.connected === false,
    );
  });

  it("abandons the shot when someone drops", async () => {
    const couple = await seatCouple();
    await startShooting(couple);
    couple.guest.hangUp();
    await couple.host.sees(
      ({ phase, notice }) => phase === "framing" && notice === "partner-dropped",
    );
  });

  it("abandons a shot nobody acknowledges", async () => {
    const couple = await seatCouple();
    await startShooting(couple);
    await afterWaiting(5_000, couple.roomId);
    expect(couple.host.room?.phase).toBe("shooting");
    await afterWaiting(1_500, couple.roomId);
    await couple.host.sees(({ notice }) => notice === "capture-failed");
  });
});

describe("stills", () => {
  it("are held for the partner only until they have them", async () => {
    const couple = await seatCouple();
    const { guest, hostKeys, guestKeys } = couple;
    const takeId = await startShooting(couple);
    expect((await getStill(guestKeys, takeId)).status).toBe(404);
    expect((await putStill(hostKeys, takeId, jpegOf(1))).status).toBe(204);
    expect((await putStill(hostKeys, takeId, jpegOf(1, 1))).status).toBe(204);

    const received = await getStill(guestKeys, takeId);
    expect(received.headers.get("content-type")).toBe("image/jpeg");
    expect(received.headers.get("cache-control")).toBe("no-store");
    expect(new Uint8Array(await received.arrayBuffer())).toEqual(jpegOf(1, 1));
    expect((await getStill(hostKeys, takeId)).status).toBe(404);

    await exposeShot(couple, takeId);
    expect((await getStill(guestKeys, takeId)).status).toBe(200);
    guest.do({ type: "confirm-delivery", takeId });
    await guest.sees(({ slots }) => slots[0]?.kept?.delivered.includes("host") === true);
    expect((await getStill(guestKeys, takeId)).status).toBe(404);
    expect((await putStill(hostKeys, takeId, jpegOf(1))).status).toBe(204);
    expect((await getStill(guestKeys, takeId)).status).toBe(404);
  });

  it("are refused without a seat, or for a shot that does not exist", async () => {
    const couple = await seatCouple();
    const takeId = await startShooting(couple);
    const stranger = { roomId: couple.roomId, seatKey: "wrong" };
    expect((await putStill(stranger, takeId, jpegOf(1))).status).toBe(401);
    expect((await getStill(stranger, takeId)).status).toBe(401);
    expect((await putStill(couple.hostKeys, "other", jpegOf(1))).status).toBe(404);
  });

  it("are dropped with a shot that failed", async () => {
    const couple = await seatCouple();
    const takeId = await startShooting(couple);
    await putStill(couple.hostKeys, takeId, jpegOf(1));
    couple.guest.do({ type: "pause" });
    await couple.host.sees(({ notice }) => notice === "paused");
    expect((await getStill(couple.guestKeys, takeId)).status).toBe(404);
  });
});

describe("the end", () => {
  async function expectGone({ roomId, inviteKey, code, hostKeys }: Couple): Promise<void> {
    expect(await lookup(inviteKey)).toEqual({ status: "unavailable" });
    expect(await lookup(code)).toEqual({ status: "unavailable" });
    expect((await knock(inviteKey)).status).toBe(404);
    expect((await putStill(hostKeys, "take", jpegOf(1))).status).toBe(404);
    const late = await Phone.join(hostKeys);
    await late.isClosedWith(CLOSE_CODES.expired);
    expect(await storedRows(roomId)).toEqual({ keys: 0, tables: [], alarm: null });
  }

  it("erases everything when someone leaves, and tells the partner why", async () => {
    const couple = await seatCouple();
    const takeId = await startShooting(couple);
    await putStill(couple.hostKeys, takeId, jpegOf(1));
    couple.guest.do({ type: "leave" });
    await couple.host.isClosedWith(CLOSE_CODES.partnerLeft);
    await couple.guest.isClosedWith(1000);
    await expectGone(couple);
  });

  it("still hears someone who leaves and hangs up in the same breath", async () => {
    const couple = await seatCouple();
    couple.guest.do({ type: "leave" });
    couple.guest.hangUp();
    await couple.host.isClosedWith(CLOSE_CODES.partnerLeft);
    await expectGone(couple);
  });

  it("erases everything after 24 hours", async () => {
    const couple = await seatCouple();
    await afterWaiting(ROOM_LIFETIME_MS + 1, couple.roomId);
    await couple.host.isClosedWith(CLOSE_CODES.expired);
    await couple.guest.isClosedWith(CLOSE_CODES.expired);
    await expectGone(couple);
  });

  it("leaves no trace of rooms that never existed", async () => {
    const roomId = "A".repeat(22);
    const phone = await Phone.join({ roomId, seatKey: "any" });
    await phone.isClosedWith(CLOSE_CODES.expired);
    expect(await storedRows(roomId)).toEqual({ keys: 0, tables: [], alarm: null });
  });
});
