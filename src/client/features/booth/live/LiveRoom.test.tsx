import type { RoomState } from "@shared/room/state.ts";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { savedSeat } from "../../../api/index.ts";
import type { LiveSnapshot } from "../../../booth/contracts.ts";
import { openCamera } from "../../../camera/index.ts";
import { aCamera, aStripRenderer } from "../testing/doubles.ts";
import {
  aLiveSession,
  anEmptySlot,
  aRoom,
  aTake,
  type FakeLiveSession,
  fullSlots,
  stillsFor,
  withPerson,
} from "../testing/live-fixtures.ts";
import { LiveRoom } from "./LiveRoom.tsx";

vi.mock("../../../camera/index.ts", async (original) => ({
  ...(await original<typeof import("../../../camera/index.ts")>()),
  openCamera: vi.fn(),
}));
vi.mock("../../../strip/index.ts", async (original) => ({
  ...(await original<typeof import("../../../strip/index.ts")>()),
  createStripRenderer: () => aStripRenderer(),
  FrameSwatch: () => null,
}));

const INVITE = { inviteKey: "invite-key", code: "MINT 4207", expiresAt: Date.now() + 60_000 };

const OWN_SEAT = {
  roomId: "room",
  seatKey: "key",
  role: "host",
  expiresAt: Date.now() + 60_000,
} as const;

beforeEach(() => {
  vi.mocked(openCamera).mockImplementation(async () => aCamera());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function enter(change: Partial<LiveSnapshot>): Promise<FakeLiveSession> {
  const session = aLiveSession(change);
  await act(async () => {
    render(
      <LiveRoom
        session={session}
        credentials={{ roomId: "room", seatKey: "key" }}
        invite={INVITE}
        hostName="Mia"
        onReopen={() => undefined}
      />,
    );
  });
  return session;
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
/** Also counts a button switched off by the group it is in. */
const isDisabled = (name: string) =>
  screen.getByRole("button", { name }).closest("button[disabled], fieldset[disabled]") !== null;

/** The same room after the server accepted a change. */
const roomWith = (session: FakeLiveSession, change: Partial<RoomState>) => {
  const { room } = session.get();
  act(() => session.show({ room: aRoom({ ...room, ...change }) }));
};

describe("the lobby", () => {
  const alone = { host: { name: "Mia", connected: true, ready: false }, guest: null };

  it("shows the code and keeps the camera private until someone is let in", async () => {
    await enter({ room: aRoom({ phase: "waiting", people: alone }) });
    expect(screen.getByText("MINT 4207")).toBeTruthy();
    expect(screen.getByText(/Only you can see your camera/)).toBeTruthy();
  });

  it("lets in or turns away the person who knocked", async () => {
    const knock = { id: "knock-1", name: "Jay" };
    const session = await enter({ room: aRoom({ phase: "waiting", people: alone, knock }) });
    expect(screen.getByRole("heading", { name: "Jay would like to come in" })).toBeTruthy();
    press("Let in");
    press("Not now");
    expect(session.sent).toEqual([
      { type: "admit", knockId: "knock-1" },
      { type: "turn-away", knockId: "knock-1" },
    ]);
  });
});

describe("Secret Pose", () => {
  const shot = {
    id: "take-1",
    slot: 1,
    follows: false,
    openedAt: 0,
    acknowledged: [],
    fireAt: null,
    captured: [],
  } as const;

  it("is the host's to turn on, and the guest is told", async () => {
    const session = await enter({});
    press("Secret Pose");
    expect(session.sent).toEqual([{ type: "set-secret", secret: true }]);
    cleanup();
    await enter({ seat: "guest", room: aRoom({ secret: true }) });
    expect(screen.queryByRole("button", { name: /Secret Pose/ })).toBeNull();
    expect(screen.getByText(/Secret Pose is on/)).toBeTruthy();
  });

  it("hides the other half and the photos so far while shooting", async () => {
    await enter({
      room: aRoom({ secret: true, phase: "shooting", shot, slots: fullSlots() }),
      stills: stillsFor(),
    });
    expect(screen.getByText("Jay’s pose is a secret")).toBeTruthy();
    expect(screen.queryByRole("img", { name: "Photo 1" })).toBeNull();
  });

  it("opens the photos one at a time in review", async () => {
    await enter({
      room: aRoom({ secret: true, phase: "review", slots: fullSlots() }),
      stills: stillsFor(),
    });
    expect(screen.getByRole("button", { name: "Photo 1" })).toBeTruthy();
    press("Photo 3, still a secret");
    expect(screen.getByRole("button", { name: "Photo 3" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Photo 2, still a secret" })).toBeTruthy();
  });
});

describe("lining up", () => {
  const everyoneReady = () => {
    const { people } = aRoom({ people: withPerson(aRoom(), "host", { ready: true }) });
    return aRoom({ people: withPerson(aRoom({ people }), "guest", { ready: true }) });
  };

  it("offers the host a start only once both are ready", async () => {
    const session = await enter({});
    expect(screen.queryByRole("button", { name: "Slide to start" })).toBeNull();
    press("I’m ready");
    expect(session.sent).toEqual([{ type: "set-ready", ready: true }]);

    roomWith(session, everyoneReady());
    press("Slide to start");
    expect(session.sent.at(-1)).toEqual({ type: "start" });
  });

  it("leaves starting and the settings to the host", async () => {
    await enter({ seat: "guest", room: everyoneReady() });
    expect(screen.queryByRole("button", { name: "Slide to start" })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText("You’re both ready. Mia starts the photos.")).toBeTruthy();
  });

  it("does not count someone who lost the connection as ready", async () => {
    const room = everyoneReady();
    await enter({ room: aRoom({ people: withPerson(room, "guest", { connected: false }) }) });
    expect(screen.queryByRole("button", { name: "Slide to start" })).toBeNull();
    expect(screen.getByText(/Their place is saved/)).toBeTruthy();
  });

  it("switches the controls off while reconnecting", async () => {
    await enter({ status: { kind: "reconnecting" } });
    expect(screen.getByText("Reconnecting. Nothing is lost.")).toBeTruthy();
    expect(isDisabled("I’m ready")).toBe(true);
  });
});

describe("between two photos", () => {
  const between = (change: Partial<RoomState> = {}) =>
    aRoom({
      slots: fullSlots().map((slot, index) => (index === 0 ? slot : { ...slot, kept: null })),
      ...change,
    });

  it("shows the photo just taken, and lines up again once it is kept", async () => {
    const session = await enter({ stills: stillsFor() });
    roomWith(session, { slots: between().slots });
    expect(screen.getByRole("heading", { name: "How’s this one?" })).toBeTruthy();
    press("Retake");
    expect(session.sent).toEqual([{ type: "retake", slot: 0 }]);
    press("Keep this one");
    expect(screen.getByText("The next photo starts once you’re both ready.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Slide to start" })).toBeNull();
  });

  it("goes straight on for somebody who comes back to the room", async () => {
    await enter({ room: between(), stills: stillsFor() });
    expect(screen.queryByRole("heading", { name: "How’s this one?" })).toBeNull();
  });

  it("gives nothing away in a Secret Pose", async () => {
    const session = await enter({ room: aRoom({ secret: true }), stills: stillsFor() });
    roomWith(session, { slots: between().slots });
    expect(screen.queryByRole("heading", { name: "How’s this one?" })).toBeNull();
  });
});

describe("a retake", () => {
  const challenged = (votes: readonly ("host" | "guest")[] = []) =>
    aRoom({
      phase: "review",
      slots: fullSlots().map((slot, index) =>
        index === 1 ? { ...slot, challenger: aTake("new"), challengerVotes: votes } : slot,
      ),
    });

  it("can be asked for while tries are left and both are here", async () => {
    const slots = fullSlots().map((slot, index) =>
      index === 0 ? { ...slot, retakesUsed: 3 } : slot,
    );
    const session = await enter({ room: aRoom({ phase: "review", slots }), stills: stillsFor() });
    press("Photo 1");
    expect(isDisabled("Retake photo 1")).toBe(true);

    press("Photo 3");
    press("Retake photo 3");
    expect(session.sent).toEqual([{ type: "retake", slot: 2 }]);
  });

  it("shows the other person's preference and sends this person's", async () => {
    const session = await enter({ room: challenged(["guest"]), stills: stillsFor() });
    expect(screen.getByText(/Jay prefers the new one/)).toBeTruthy();
    press("Use the new one");
    expect(session.sent).toEqual([{ type: "judge-retake", slot: 1, takeId: "new", accept: true }]);
  });

  it("can still be turned down after choosing it", async () => {
    const session = await enter({ room: challenged(["host"]), stills: stillsFor() });
    expect(screen.queryByRole("button", { name: "Use the new one" })).toBeNull();
    press("Keep the earlier one");
    expect(session.sent).toEqual([{ type: "judge-retake", slot: 1, takeId: "new", accept: false }]);
  });
});

describe("decorating", () => {
  const decorating = (change: Partial<RoomState> = {}) =>
    aRoom({ phase: "decorating", slots: fullSlots(), compositionRevision: 7, ...change });

  it("approves exactly the composition on screen, and asks again after a change", async () => {
    const session = await enter({ room: decorating(), stills: stillsFor() });
    press("This looks good");
    expect(session.sent).toEqual([{ type: "approve-composition", compositionRevision: 7 }]);

    roomWith(session, { approvals: ["host"] });
    expect(screen.getByText(/Waiting for Jay/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "This looks good" })).toBeNull();

    roomWith(session, { approvals: [], compositionRevision: 8 });
    press("This looks good");
    expect(session.sent.at(-1)).toEqual({ type: "approve-composition", compositionRevision: 8 });
  });

  it("waits until every half has arrived on both phones", async () => {
    await enter({ room: decorating(), stills: stillsFor(["take-0", "take-1"]) });
    expect(isDisabled("This looks good")).toBe(true);
  });

  it("gives the guest their own city and nothing else", async () => {
    await enter({ seat: "guest", room: decorating(), stills: stillsFor() });
    expect(screen.getByRole("heading", { name: "Mia is choosing the frame" })).toBeTruthy();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.queryAllByRole("switch")).toHaveLength(0);
    fireEvent.click(screen.getByRole("tab", { name: "Details" }));
    expect(screen.getByRole("combobox", { name: "Your city" })).toBeTruthy();
  });
});

describe("the finished strip", () => {
  const finished = (sharing: Partial<RoomState["sharing"]> = {}) =>
    aRoom({
      phase: "finished",
      slots: fullSlots(),
      // Long enough ago that the printer has already run.
      revealAt: Date.now() - 60_000,
      sharing: {
        strip: { status: "private" },
        gif: { status: "private" },
        reveal: { status: "private" },
        ...sharing,
      },
    });
  const keep = (sharing?: Partial<RoomState["sharing"]>, change: Partial<LiveSnapshot> = {}) =>
    enter({ room: finished(sharing), stills: stillsFor(), ...change });

  it("asks the other person before sharing is possible", async () => {
    const session = await keep();
    press("Ask to share the strip");
    expect(session.sent).toEqual([{ type: "request-sharing", medium: "strip" }]);
    expect(screen.queryByRole("button", { name: "Share the strip" })).toBeNull();
  });

  it("puts the question to the person who was asked", async () => {
    const session = await keep({ strip: { status: "requested", by: "guest" } });
    press("Yes");
    press("No");
    expect(session.sent).toEqual([
      { type: "answer-sharing", medium: "strip", approve: true },
      { type: "answer-sharing", medium: "strip", approve: false },
    ]);
  });

  it("asks about a GIF or a video even if this person never made one", async () => {
    for (const medium of ["gif", "reveal"] as const) {
      const session = await keep({ [medium]: { status: "requested", by: "guest" } });
      press("Yes");
      expect(session.sent).toEqual([{ type: "answer-sharing", medium, approve: true }]);
      cleanup();
    }
  });

  it("opens the share menu only after both agreed", async () => {
    const share = vi.fn(async () => undefined);
    Object.assign(navigator, { share, canShare: () => true });
    await keep({ strip: { status: "approved" } });
    await act(async () => press("Share the strip"));
    expect(share).toHaveBeenCalledOnce();
  });

  it("lets only the person who declined bring it up again, and never blocks saving", async () => {
    const session = await keep({ strip: { status: "declined", by: "guest" } });
    expect(screen.getByText(/Jay is keeping the strip between you two/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Ask to share it after all/ })).toBeNull();
    expect(isDisabled("Save strip")).toBe(false);

    roomWith(session, { sharing: finished({ strip: { status: "declined", by: "host" } }).sharing });
    press("Ask to share it after all");
    expect(session.sent).toEqual([{ type: "request-sharing", medium: "strip" }]);
  });

  it("can still be saved after the other person has gone", async () => {
    const session = await keep();
    act(() => session.show({ status: { kind: "ended", because: "partner-left" } }));
    expect(screen.getByText(/Jay has left, and the booth is closed/)).toBeTruthy();
    expect(isDisabled("Save strip")).toBe(false);
    expect(isDisabled("Ask to share the strip")).toBe(true);
  });
});

describe("the end of a session", () => {
  it.each([
    ["left", "You’ve left the booth"],
    ["partner-left", "Jay has left"],
    ["turned-away", "Not this time"],
    ["expired", "This booth has closed"],
    ["unauthorized", "We can’t find your place"],
  ] as const)("explains %s and forgets the seat", async (because, title) => {
    savedSeat.save(OWN_SEAT);
    await enter({ status: { kind: "ended", because } });
    expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    expect(savedSeat.load()).toBeNull();
  });

  it("leaves the seat of a newer booth in another tab alone", async () => {
    const newer = { ...OWN_SEAT, roomId: "newer" };
    savedSeat.save(newer);
    await enter({ status: { kind: "ended", because: "expired" } });
    expect(savedSeat.load()).toEqual(newer);
  });

  it("keeps the seat for the tab that took it over", async () => {
    savedSeat.save(OWN_SEAT);
    await enter({ status: { kind: "ended", because: "replaced" } });
    expect(screen.getByRole("button", { name: "Use it here instead" })).toBeTruthy();
    expect(savedSeat.load()).toEqual(OWN_SEAT);
  });

  it("asks before leaving someone behind", async () => {
    const session = await enter({ room: aRoom({ slots: [anEmptySlot, ...fullSlots().slice(1)] }) });
    press("Leave the booth");
    expect(session.get().status.kind).toBe("online");
    press("Leave");
    expect(session.get().status).toEqual({ kind: "ended", because: "left" });
  });
});

describe("without a connection", () => {
  it("keeps somebody at the door, who can still give up", async () => {
    await enter({ status: { kind: "reconnecting" }, seat: null, room: null });
    expect(screen.getByRole("heading", { name: /Waiting for Mia/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
  });

  it("never leaves somebody on a loading screen with no way out", async () => {
    await enter({ status: { kind: "connecting" }, seat: null, room: null });
    expect(screen.getByRole("button", { name: "Leave" })).toBeTruthy();
  });
});

describe("photos that stayed on another device", () => {
  const room = { slots: fullSlots() };
  const held = stillsFor(["take-0", "take-2", "take-3"]);

  it("says so, and offers to take them again", async () => {
    await enter({
      room: aRoom({ ...room, phase: "review" }),
      stills: held,
      lost: new Set(["take-1"]),
    });
    press("Photo 2, not on this device");
    expect(screen.getByText(/It’s on the device you used before/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retake photo 2" })).toBeTruthy();
  });

  it("explains why the strip can’t be approved", async () => {
    await enter({
      room: aRoom({ ...room, phase: "decorating" }),
      stills: held,
      lost: new Set(["take-1"]),
    });
    expect(screen.getByText(/Photo 2 isn’t on this device/)).toBeTruthy();
  });
});
