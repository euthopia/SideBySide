import type { Seat } from "@shared/booth/vocabulary.ts";
import { CLOSE_CODES } from "@shared/room/protocol.ts";
import type { RoomState, Shot } from "@shared/room/state.ts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveSession } from "../booth/contracts.ts";
import { openLiveSession } from "./index.ts";
import { FakePeer, FakeSocket, fakeCamera, roomState } from "./testing.ts";

const CREDENTIALS = { roomId: "room-1", seatKey: "secret" };
const SERVER_AHEAD_MS = 1_000_000;
const JPEG_BYTES = new TextEncoder().encode("partner half").buffer;

const fetchMock = vi.fn<typeof fetch>();
const decodeImage = vi.fn();
let session: LiveSession;

beforeEach(() => {
  vi.useFakeTimers();
  FakeSocket.all.length = 0;
  FakePeer.all.length = 0;
  vi.stubGlobal("WebSocket", FakeSocket);
  vi.stubGlobal("RTCPeerConnection", FakePeer);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("createImageBitmap", decodeImage);
  decodeImage.mockResolvedValue({ close: () => undefined });
  fetchMock.mockImplementation(async (url) =>
    String(url).endsWith("/ice")
      ? Response.json({ iceServers: [] })
      : Response.json({ error: "missing" }, { status: 404 }),
  );
  session = openLiveSession(CREDENTIALS);
});

afterEach(() => {
  session.dispose();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
  decodeImage.mockReset();
  vi.useRealTimers();
});

const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

async function enter(state: RoomState = roomState(), seat: Seat = "host") {
  FakeSocket.latest.open();
  show(state, seat);
  await wait();
}

const show = (state: RoomState, seat: Seat = "host") =>
  FakeSocket.latest.receive({ type: "room", seat, state });

/** Answers clock messages as a server whose clock is ahead by a known amount. */
function synchroniseClock() {
  for (const message of FakeSocket.latest.messages) {
    if (message.type !== "clock") continue;
    const serverTime = message.sentAt + SERVER_AHEAD_MS;
    FakeSocket.latest.receive({ type: "clock", sentAt: message.sentAt, serverTime });
  }
}

const shot = (change: Partial<Shot> = {}): Shot => ({
  id: "take-1",
  slot: 0,
  follows: false,
  openedAt: 0,
  acknowledged: [],
  fireAt: null,
  captured: [],
  ...change,
});

const shooting = (revision: number, change: Partial<Shot> = {}) =>
  roomState({ phase: "shooting", revision, shot: shot(change) });

/** The room after both captured, with the halves that `delivered` says have arrived. */
const withTake = (revision: number, delivered: readonly Seat[] = []) => {
  const { slots } = roomState();
  const first = { kept: { id: "take-1", delivered }, challenger: null, challengerVotes: [] };
  return roomState({ revision, slots: slots.with(0, { ...first, retakesUsed: 0 }) });
};

const commandsOfType = (type: string) =>
  FakeSocket.latest.commands.filter((command) => command.type === type);

const previewsSent = () => FakeSocket.latest.sent.filter((data) => typeof data !== "string");

const stillRequests = (method: string) =>
  fetchMock.mock.calls.filter(
    ([url, init]) =>
      url === "/api/rooms/room-1/stills/take-1" && (init?.method ?? "GET") === method,
  );

describe("the room connection", () => {
  it("proves the seat in the first message, not in the address", async () => {
    await enter();
    expect(FakeSocket.latest.url).toMatch(/^ws:.*\/api\/rooms\/room-1\/socket$/);
    expect(FakeSocket.latest.messages[0]).toEqual({ type: "hello", seatKey: "secret" });
    expect(session.get()).toMatchObject({ status: { kind: "online" }, seat: "host" });
  });

  it("shows a guest that they are still knocking", () => {
    FakeSocket.latest.open();
    FakeSocket.latest.receive({ type: "knocking" });
    expect(session.get()).toMatchObject({ status: { kind: "knocking" }, room: null });
  });

  it("ignores a state older than the one it holds and keeps the same snapshot", async () => {
    await enter(roomState({ revision: 5 }));
    const before = session.get();
    show(roomState({ revision: 4, mood: "cool" }));
    expect(session.get()).toBe(before);
  });

  it("keeps the room on screen while reconnecting, then resumes", async () => {
    await enter();
    FakeSocket.latest.drop();
    expect(session.get()).toMatchObject({
      status: { kind: "reconnecting" },
      room: { revision: 1 },
    });
    await wait(1000);
    expect(FakeSocket.all).toHaveLength(2);
    await enter();
    expect(session.get().status).toEqual({ kind: "online" });
  });

  it("reconnects at once when the network returns", async () => {
    await enter();
    FakeSocket.latest.drop();
    window.dispatchEvent(new Event("online"));
    expect(FakeSocket.all).toHaveLength(2);
  });

  it("tries again when the room closed it for saying nothing, and keeps its photos", async () => {
    await enter();
    FakeSocket.latest.drop(CLOSE_CODES.saidNothing);
    expect(session.get().status).toEqual({ kind: "reconnecting" });
  });

  it("replaces a connection that has gone silent", async () => {
    await enter();
    await wait(15_000);
    expect(FakeSocket.latest.sent).toContain("ping");
    FakeSocket.latest.receiveRaw("pong");
    await wait(14_000);
    expect(session.get().status.kind).toBe("online");
    await wait(10_000);
    expect(session.get().status.kind).toBe("reconnecting");
  });

  it.each([
    [CLOSE_CODES.turnedAway, "turned-away"],
    [CLOSE_CODES.expired, "expired"],
    [CLOSE_CODES.partnerLeft, "partner-left"],
    [CLOSE_CODES.replaced, "replaced"],
    [CLOSE_CODES.unauthorized, "unauthorized"],
  ])("ends for good on close code %i", async (code, because) => {
    await enter();
    FakeSocket.latest.drop(code);
    await wait(60_000);
    expect(session.get().status).toEqual({ kind: "ended", because });
    expect(FakeSocket.all).toHaveLength(1);
    expect(FakePeer.latest.isClosed).toBe(true);
  });

  it("surfaces a refused command until the next one, but not refusals of its own messages", async () => {
    await enter();
    FakeSocket.latest.receive({ type: "rejected", command: "confirm-delivery", reason: "stale" });
    expect(session.get().lastRejection).toBeNull();
    FakeSocket.latest.receive({ type: "rejected", command: "start", reason: "not-ready" });
    expect(session.get().lastRejection).toEqual({ command: "start", reason: "not-ready" });
    session.send({ type: "set-ready", ready: true });
    expect(session.get().lastRejection).toBeNull();
  });
});

describe("leaving", () => {
  it("tells the room and closes", async () => {
    await enter();
    session.leave();
    expect(commandsOfType("leave")).toHaveLength(1);
    expect(FakeSocket.latest.readyState).toBe(3);
    expect(session.get().status).toEqual({ kind: "ended", because: "left" });
  });

  it("still tells the room when said offline, even after the screen has gone", async () => {
    await enter();
    FakeSocket.latest.drop();
    session.leave();
    session.dispose();
    await wait(1000);
    FakeSocket.latest.open();
    expect(FakeSocket.latest.messages.map(({ type }) => type)).toEqual(["hello", "command"]);
    expect(commandsOfType("leave")).toHaveLength(1);
  });

  it("disposes without leaving, without reconnecting and without stopping the camera", async () => {
    const camera = fakeCamera();
    session.useCamera(camera);
    await enter();
    session.dispose();
    expect(vi.getTimerCount()).toBe(0);
    expect(commandsOfType("leave")).toHaveLength(0);
    expect(FakeSocket.latest.readyState).toBe(3);
    expect(camera.stop).not.toHaveBeenCalled();
  });
});

describe("the shutter", () => {
  async function readyToShoot() {
    await enter();
    await wait(1000);
    synchroniseClock();
  }

  it("acknowledges only once it has a camera and knows the server's time", async () => {
    await enter(shooting(2));
    session.useCamera(fakeCamera());
    expect(commandsOfType("acknowledge-shot")).toHaveLength(0);
    await wait(1000);
    synchroniseClock();
    expect(commandsOfType("acknowledge-shot")).toEqual([
      { type: "acknowledge-shot", shotId: "take-1" },
    ]);
  });

  it("captures its half at the agreed server time", async () => {
    const camera = fakeCamera();
    session.useCamera(camera);
    await readyToShoot();
    const time = session.serverNow() + 4800;
    show(shooting(2, { acknowledged: ["host", "guest"], fireAt: time }));

    await wait(4799);
    expect(camera.capture).not.toHaveBeenCalled();
    await wait(10);
    expect(camera.capture).toHaveBeenCalledWith({ aspect: 2 / 3, height: 1440 });
    expect(session.get().stills.get("take-1")?.host).toBeDefined();
    expect(commandsOfType("report-capture")).toEqual([
      { type: "report-capture", shotId: "take-1", ok: true },
    ]);
  });

  it("never fires a cancelled shot", async () => {
    const camera = fakeCamera();
    session.useCamera(camera);
    await readyToShoot();
    show(shooting(2, { acknowledged: ["host", "guest"], fireAt: session.serverNow() + 1000 }));
    await wait(500);
    show(roomState({ revision: 3, notice: "paused" }));
    await wait(5000);
    expect(camera.capture).not.toHaveBeenCalled();
  });

  it("reports a failure instead of a photo when it is far too late", async () => {
    const camera = fakeCamera();
    session.useCamera(camera);
    await readyToShoot();
    show(shooting(2, { acknowledged: ["host", "guest"], fireAt: session.serverNow() - 500 }));
    await wait(10);
    expect(camera.capture).not.toHaveBeenCalled();
    expect(commandsOfType("report-capture")).toEqual([
      { type: "report-capture", shotId: "take-1", ok: false },
    ]);
  });

  it("repeats a report the room may have missed when the connection dropped", async () => {
    session.useCamera(fakeCamera());
    await readyToShoot();
    const fired = { acknowledged: ["host", "guest"], fireAt: session.serverNow() + 100 } as const;
    show(shooting(2, fired));
    await wait(200);
    FakeSocket.latest.drop();
    await wait(1000);
    await enter(shooting(2, fired));
    expect(commandsOfType("report-capture")).toHaveLength(1);
  });
});

describe("seeing the partner", () => {
  const partnerVideo = {} as MediaStream;
  const camerasDescribed = () =>
    FakeSocket.latest.messages.flatMap((message) =>
      message.type === "signal" && JSON.stringify(message.data).includes('"camera"')
        ? [message.data]
        : [],
    );
  const offerFromPartner = (from: string, to: string | null = null) =>
    FakeSocket.latest.receive({
      type: "signal",
      data: { kind: "link", from, to, payload: { description: { type: "offer", sdp: "v=0" } } },
    });

  it("makes no connection until both people are in", async () => {
    const alone = { host: roomState().people.host, guest: null };
    await enter(roomState({ phase: "waiting", people: alone }));
    expect(FakePeer.all).toHaveLength(0);
    show(roomState({ revision: 2 }));
    await wait();
    expect(FakePeer.all).toHaveLength(1);
  });

  it("shows live video the way the partner's print will be mirrored", async () => {
    await enter();
    FakePeer.latest.showVideo(partnerVideo);
    expect(session.get().partner).toEqual({ kind: "none" });
    FakePeer.latest.become("connected");
    FakeSocket.latest.receive({ type: "signal", data: { kind: "camera", mirrored: false } });
    expect(session.get().partner).toEqual({
      kind: "stream",
      stream: partnerVideo,
      mirrored: false,
    });
  });

  it("describes and shares its own camera, and swaps it without reconnecting", async () => {
    await enter();
    session.useCamera(fakeCamera());
    session.useCamera(fakeCamera({ facing: "rear", mirrored: false }));
    await wait();
    expect(camerasDescribed()).toEqual([
      { kind: "camera", mirrored: true },
      { kind: "camera", mirrored: false },
    ]);
    expect(FakePeer.latest.sender.replaceTrack).toHaveBeenCalledOnce();
    expect(FakePeer.latest.sender.setParameters.mock.lastCall?.[0].encodings[0]).toMatchObject({
      scaleResolutionDownBy: 3,
      maxBitrate: 600_000,
    });
  });

  it("describes its camera again to a partner who has come back", async () => {
    session.useCamera(fakeCamera());
    await enter();
    const { host, guest } = roomState().people;
    const away = { host, guest: guest && { ...guest, connected: false } };
    show(roomState({ revision: 2, people: away }));
    show(roomState({ revision: 3 }));
    expect(camerasDescribed()).toHaveLength(2);
  });

  it("falls back to a still each second, and returns to video once connected", async () => {
    session.useCamera(fakeCamera());
    await enter();
    await wait(11_000);
    expect(previewsSent().length).toBeGreaterThanOrEqual(2);

    const revoke = vi.spyOn(URL, "revokeObjectURL");
    FakeSocket.latest.receiveRaw(JPEG_BYTES);
    const first = session.get().partner;
    FakeSocket.latest.receiveRaw(JPEG_BYTES);
    expect(first).toEqual({ kind: "stills", url: revoke.mock.calls[0]?.[0] });

    FakePeer.latest.showVideo(partnerVideo);
    FakePeer.latest.become("connected");
    expect(session.get().partner.kind).toBe("stream");
    expect(revoke).toHaveBeenCalledTimes(2);
    const sentBefore = previewsSent().length;
    await wait(3000);
    expect(previewsSent()).toHaveLength(sentBefore);
  });

  it("starts a fresh connection when the partner has reloaded", async () => {
    await enter(roomState(), "guest");
    const first = FakePeer.latest;
    offerFromPartner("host-a");
    await wait();
    expect(first.remoteDescription).not.toBeNull();

    offerFromPartner("host-b");
    await wait();
    expect(first.isClosed).toBe(true);
    expect(FakePeer.all).toHaveLength(2);
    expect(FakePeer.latest.remoteDescription).toMatchObject({ type: "offer" });
  });

  it("ignores messages meant for a connection it has already replaced", async () => {
    await enter(roomState(), "guest");
    offerFromPartner("host-a", "someone-else");
    await wait();
    expect(FakePeer.latest.remoteDescription).toBeNull();
  });
});

describe("delivering halves", () => {
  beforeEach(() => session.useCamera(fakeCamera()));

  async function captureHalf() {
    await enter();
    await wait(1000);
    synchroniseClock();
    show(shooting(2, { acknowledged: ["host", "guest"], fireAt: session.serverNow() + 100 }));
    await wait(200);
  }

  it("sends its half directly, and not through the server once the room knows it arrived", async () => {
    await captureHalf();
    FakePeer.latest.become("connected");
    show(withTake(3));
    await wait(100);
    const [header, ...chunks] = FakePeer.latest.channel.sent;
    expect(JSON.parse(String(header))).toEqual({ takeId: "take-1", size: 8 });
    await expect(new Blob(chunks as ArrayBuffer[]).text()).resolves.toBe("captured");

    show(withTake(4, ["host"]));
    await wait(20_000);
    expect(stillRequests("PUT")).toHaveLength(0);
  });

  it("goes through the server when the direct half is not confirmed in time", async () => {
    await captureHalf();
    FakePeer.latest.become("connected");
    show(withTake(3));
    await wait(3900);
    expect(stillRequests("PUT")).toHaveLength(0);
    await wait(200);
    expect(stillRequests("PUT")).toHaveLength(1);
  });

  it("goes straight to the server without a direct connection, retrying until accepted", async () => {
    await captureHalf();
    let refusals = 2;
    fetchMock.mockImplementation(async (_url, init) => {
      if (init?.method !== "PUT") return Response.json({ error: "missing" }, { status: 404 });
      if (refusals-- > 0) throw new TypeError("offline");
      return new Response(null, { status: 204 });
    });
    show(withTake(3));
    await wait(30_000);
    expect(stillRequests("PUT")).toHaveLength(3);
  });

  it("confirms a half received directly only after checking it can be shown", async () => {
    await enter(withTake(2));
    const { channel } = FakePeer.latest;
    const header = JSON.stringify({ takeId: "take-1", size: 12 });

    decodeImage.mockRejectedValueOnce(new Error("corrupt"));
    channel.receive(header);
    channel.receive(JPEG_BYTES);
    await wait();
    expect(commandsOfType("confirm-delivery")).toHaveLength(0);

    channel.receive(header);
    channel.receive(JPEG_BYTES.slice(0, 5));
    channel.receive(JPEG_BYTES.slice(5));
    await wait();
    expect(await session.get().stills.get("take-1")?.guest?.text()).toBe("partner half");
    expect(commandsOfType("confirm-delivery")).toEqual([
      { type: "confirm-delivery", takeId: "take-1" },
    ]);
  });

  it("fetches a missing half from the server, and stops asking once it has it", async () => {
    await enter(withTake(2));
    await wait(5000);
    expect(stillRequests("GET").length).toBeGreaterThan(0);
    fetchMock.mockImplementation(async () => new Response(JPEG_BYTES));
    await wait(9000);
    expect(session.get().stills.get("take-1")?.guest).toBeDefined();
    const asked = stillRequests("GET").length;
    await wait(5000);
    expect(stillRequests("GET")).toHaveLength(asked);
    expect(commandsOfType("confirm-delivery")).toHaveLength(1);
  });

  it("knows a half that was delivered to another device will never arrive here", async () => {
    await enter(withTake(2, ["guest"]));
    expect([...session.get().lost]).toEqual(["take-1"]);
    await wait(5000);
    expect(stillRequests("GET")).toHaveLength(0);
  });

  it("does not give up on a half that is still on its way", async () => {
    await captureHalf();
    show(withTake(3));
    expect(session.get().lost.size).toBe(0);
  });

  it("drops halves of takes the room no longer knows", async () => {
    await captureHalf();
    expect(session.get().stills.size).toBe(1);
    show(roomState({ revision: 3, notice: "capture-failed" }));
    expect(session.get().stills.size).toBe(0);
  });
});
