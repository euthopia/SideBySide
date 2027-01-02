import { describe, expect, it } from "vitest";
import type { Pace, Seat } from "../booth/vocabulary.ts";
import type { RoomCommand } from "./commands.ts";
import type { RoomState } from "./state.ts";
import {
  createRoomState,
  nextDeadline,
  type RoomFact,
  type TransitionContext,
  type TransitionResult,
  transition,
} from "./transition.ts";

const T0 = 1_000_000;
const EXPIRES_AT = T0 + 86_400_000;

/** Plays a session forward with a clock the test controls. */
class Session {
  state: RoomState;
  now = T0;
  #ids = 0;

  constructor() {
    this.state = createRoomState(
      { hostName: "Mina", card: "classic", expiresAt: EXPIRES_AT },
      this.#context(),
    );
  }

  #context(): TransitionContext {
    return { now: this.now, newId: () => `shot-${++this.#ids}`, random: () => 0.5 };
  }

  #advance(result: TransitionResult): string {
    if (!result.ok) return result.reason;
    this.state = result.state;
    return "ok";
  }

  learn(fact: RoomFact): string {
    return this.#advance(transition(this.state, fact, this.#context()));
  }

  do(seat: Seat, command: RoomCommand): string {
    return this.#advance(transition(this.state, { seat, command }, this.#context()));
  }

  both(command: RoomCommand): void {
    expect(this.do("host", command)).toBe("ok");
    expect(this.do("guest", command)).toBe("ok");
  }

  get shotId(): string {
    return this.state.shot?.id ?? "no-shot";
  }

  schedule(): this {
    this.both({ type: "acknowledge-shot", shotId: this.shotId });
    return this;
  }

  capture(): this {
    this.schedule();
    this.now = this.state.shot?.fireAt ?? this.now;
    this.both({ type: "report-capture", shotId: this.shotId, ok: true });
    return this;
  }

  toFraming(): this {
    this.learn({ type: "connected", seat: "host" });
    this.learn({ type: "knocked", knock: { id: "k1", name: "Theo" } });
    this.do("host", { type: "admit", knockId: "k1" });
    this.learn({ type: "connected", seat: "guest" });
    return this;
  }

  toShooting(pace: Pace = "auto"): this {
    this.toFraming().do("host", { type: "set-pace", pace });
    this.both({ type: "set-ready", ready: true });
    expect(this.do("host", { type: "start" })).toBe("ok");
    return this;
  }

  toReview(): this {
    this.toShooting();
    while (this.state.phase === "shooting") this.capture();
    return this;
  }

  deliverAll(): this {
    for (const { kept } of this.state.slots) {
      if (kept) this.both({ type: "confirm-delivery", takeId: kept.id });
    }
    return this;
  }

  toDecorating(): this {
    this.toReview().deliverAll();
    expect(this.do("guest", { type: "continue-to-decorate" })).toBe("ok");
    return this;
  }

  approve(): this {
    this.both({
      type: "approve-composition",
      compositionRevision: this.state.compositionRevision,
    });
    return this;
  }

  toFinished(): this {
    return this.toDecorating().approve();
  }

  readyAgain(): this {
    this.both({ type: "set-ready", ready: true });
    return this;
  }

  retakeSlot(slot: number): string {
    const outcome = this.do("host", { type: "retake", slot });
    if (outcome === "ok") this.capture();
    return outcome;
  }

  challengerId(slot: number): string {
    return this.state.slots[slot]?.challenger?.id ?? "no-challenger";
  }
}

const session = () => new Session();

describe("every room", () => {
  it("starts with the host waiting and four different prompts", () => {
    const { state } = session();
    expect(state).toMatchObject({ phase: "waiting", revision: 0, knock: null, countdown: 3 });
    expect(new Set(state.prompts).size).toBe(4);
    expect(state.slots).toHaveLength(4);
  });

  it("counts each accepted change once, and a repeated one not at all", () => {
    const s = session();
    s.do("host", { type: "set-countdown", seconds: 10 });
    expect(s.state.revision).toBe(1);
    const before = s.state;
    expect(s.do("host", { type: "set-countdown", seconds: 10 })).toBe("ok");
    expect(s.state).toBe(before);
  });

  it("keeps the host's controls to the host", () => {
    const s = session().toFraming();
    const hostOnly: RoomCommand[] = [
      { type: "start" },
      { type: "set-mood", mood: "cool" },
      { type: "set-pace", pace: "auto" },
      { type: "set-countdown", seconds: 5 },
      { type: "set-frame", frame: "red-thread" },
      { type: "set-film", film: "milk-tea" },
      { type: "set-secret", secret: true },
      { type: "admit", knockId: "k1" },
    ];
    for (const command of hostOnly) expect(s.do("guest", command)).toBe("not-allowed");
  });

  it("settles Secret Pose before the first photo, and keeps it through a retake", () => {
    const s = session().toFraming();
    expect(s.state.secret).toBe(false);
    expect(s.do("host", { type: "set-secret", secret: true })).toBe("ok");
    expect(s.state.secret).toBe(true);
    const decorating = session().toDecorating();
    expect(decorating.do("host", { type: "set-secret", secret: true })).toBe("wrong-phase");
  });

  it("does not treat leaving as a change of state", () => {
    expect(session().do("host", { type: "leave" })).toBe("wrong-phase");
  });
});

describe("the door", () => {
  const knock = (id: string) => ({ type: "knocked", knock: { id, name: "Theo" } }) as const;

  it("lets one person knock at a time", () => {
    const s = session();
    expect(s.learn(knock("k1"))).toBe("ok");
    expect(s.learn(knock("k2"))).toBe("not-ready");
    expect(s.state.knock?.id).toBe("k1");
  });

  it("seats the person the host admits", () => {
    const s = session();
    s.learn(knock("k1"));
    expect(s.do("host", { type: "admit", knockId: "k0" })).toBe("stale");
    expect(s.do("host", { type: "admit", knockId: "k1" })).toBe("ok");
    expect(s.state).toMatchObject({
      phase: "framing",
      knock: null,
      people: { guest: { name: "Theo", connected: false, ready: false } },
    });
    expect(s.learn(knock("k2"))).toBe("wrong-phase");
  });

  it("frees the door when a knock is turned away or withdrawn", () => {
    const s = session();
    s.learn(knock("k1"));
    expect(s.do("host", { type: "turn-away", knockId: "k1" })).toBe("ok");
    expect(s.learn(knock("k2"))).toBe("ok");
    expect(s.learn({ type: "knock-withdrawn", knockId: "k2" })).toBe("ok");
    expect(s.state).toMatchObject({ phase: "waiting", knock: null });
  });
});

describe("framing", () => {
  it("starts only when both are ready and connected", () => {
    const s = session().toFraming();
    expect(s.do("host", { type: "start" })).toBe("not-ready");
    s.both({ type: "set-ready", ready: true });
    s.learn({ type: "disconnected", seat: "guest" });
    expect(s.state.people.guest).toMatchObject({ connected: false, ready: false });
    expect(s.do("host", { type: "start" })).toBe("not-ready");
    s.learn({ type: "connected", seat: "guest" });
    s.do("guest", { type: "set-ready", ready: true });
    expect(s.do("host", { type: "start" })).toBe("ok");
    expect(s.state).toMatchObject({ phase: "shooting", shot: { slot: 0, fireAt: null } });
  });

  it("re-deals prompts for a new mood, except where a photo is already kept", () => {
    const s = session().toShooting().capture();
    s.do("host", { type: "pause" });
    const before = s.state.prompts;
    expect(s.do("host", { type: "set-mood", mood: "chaotic" })).toBe("ok");
    expect(s.state.prompts[0]).toBe(before[0]);
    expect(s.state.prompts.slice(1)).not.toEqual(before.slice(1));
    expect(new Set(s.state.prompts).size).toBe(4);
  });

  it("lets either person swap one prompt for a new one", () => {
    const s = session().toFraming();
    const before = s.state.prompts;
    expect(s.do("guest", { type: "skip-prompt", slot: 2 })).toBe("ok");
    expect(before).not.toContain(s.state.prompts[2]);
    expect(s.state.prompts.filter((_, i) => i !== 2)).toEqual(before.filter((_, i) => i !== 2));
  });

  it("while shooting, swaps only the current prompt and only before the shutter", () => {
    const s = session().toShooting().schedule();
    expect(s.do("guest", { type: "skip-prompt", slot: 1 })).toBe("stale");
    expect(s.do("guest", { type: "skip-prompt", slot: 0 })).toBe("ok");
    s.now = s.state.shot?.fireAt ?? 0;
    expect(s.do("guest", { type: "skip-prompt", slot: 0 })).toBe("stale");
  });
});

describe("shooting", () => {
  it("schedules the shutter once both phones acknowledge the shot", () => {
    const s = session().toShooting();
    s.do("host", { type: "acknowledge-shot", shotId: s.shotId });
    expect(s.state.shot?.fireAt).toBeNull();
    s.now += 200;
    s.do("guest", { type: "acknowledge-shot", shotId: s.shotId });
    expect(s.state.shot?.fireAt).toBe(T0 + 200 + 3_000 + 3_000);
  });

  it("fills all four slots one after another, then goes to review", () => {
    const s = session().toShooting();
    const ids: string[] = [];
    for (let slot = 0; slot < 4; slot++) {
      expect(s.state.shot?.slot).toBe(slot);
      ids.push(s.shotId);
      s.capture();
    }
    expect(s.state).toMatchObject({ phase: "review", shot: null });
    expect(s.state.slots.map((slot) => slot.kept?.id)).toEqual(ids);
  });

  it("refuses a capture that was never scheduled or belongs to an older shot", () => {
    const s = session().toShooting();
    const first = s.shotId;
    expect(s.do("host", { type: "report-capture", shotId: first, ok: true })).toBe("not-ready");
    s.capture();
    expect(s.do("host", { type: "report-capture", shotId: first, ok: true })).toBe("stale");
    expect(s.do("host", { type: "acknowledge-shot", shotId: first })).toBe("stale");
  });

  it.each([
    ["paused", (s: Session) => s.do("guest", { type: "pause" })],
    [
      "capture-failed",
      (s: Session) => s.do("host", { type: "report-capture", shotId: s.shotId, ok: false }),
    ],
    ["capture-failed", (s: Session) => s.learn({ type: "deadline-passed" })],
    ["partner-dropped", (s: Session) => s.learn({ type: "disconnected", seat: "guest" })],
  ])("steps back to framing with '%s' and keeps earlier photos", (notice, interrupt) => {
    const s = session().toShooting().capture().schedule();
    const kept = s.state.slots[0]?.kept;
    expect(interrupt(s)).toBe("ok");
    expect(s.state).toMatchObject({ phase: "framing", shot: null, notice });
    expect(s.state.people.host?.ready).toBe(false);
    expect(s.state.people.guest?.ready).toBe(false);
    expect(s.state.slots[0]?.kept).toEqual(kept);
  });

  it("resumes at the first empty slot and clears the notice", () => {
    const s = session().toShooting().capture();
    s.do("host", { type: "pause" });
    s.both({ type: "set-ready", ready: true });
    s.do("host", { type: "start" });
    expect(s.state).toMatchObject({ notice: null, shot: { slot: 1 } });
  });

  it("refuses to pause once the shutter time has come", () => {
    const s = session().toShooting().schedule();
    s.now = s.state.shot?.fireAt ?? 0;
    expect(s.do("host", { type: "pause" })).toBe("stale");
    expect(s.state.phase).toBe("shooting");
  });

  it("gives phones 6 s to acknowledge and 8 s after the shutter to report", () => {
    const s = session().toShooting();
    expect(nextDeadline(s.state)).toBe(T0 + 6_000);
    s.schedule();
    expect(nextDeadline(s.state)).toBe(T0 + 3_000 + 3_000 + 8_000);
  });

  it("has nothing but expiry to wait for between shots", () => {
    expect(nextDeadline(session().toFraming().state)).toBe(EXPIRES_AT);
  });
});

describe("one photo at a time", () => {
  const stepped = () => session().toShooting("step").capture();

  it("is how every booth starts", () => {
    expect(session().state.pace).toBe("step");
  });

  it("stops after each photo until both are ready again, and then starts by itself", () => {
    const s = stepped();
    expect(s.state).toMatchObject({ phase: "framing", shot: null });
    expect(s.do("host", { type: "set-ready", ready: true })).toBe("ok");
    expect(s.state.phase).toBe("framing");
    expect(s.do("guest", { type: "set-ready", ready: true })).toBe("ok");
    expect(s.state).toMatchObject({ phase: "shooting", shot: { slot: 1, follows: false } });
  });

  it("lets either of them take the last photo again, and keeps the first take until both agree", () => {
    const s = stepped();
    const first = s.state.slots[0]?.kept?.id;
    s.retakeSlot(0);
    const takeId = s.challengerId(0);
    expect(s.state).toMatchObject({
      phase: "framing",
      slots: [{ kept: { id: first } }, {}, {}, {}],
    });

    s.both({ type: "set-ready", ready: true });
    expect(s.state.phase).toBe("framing");
    expect(s.do("host", { type: "start" })).toBe("not-ready");

    s.both({ type: "judge-retake", slot: 0, takeId, accept: true });
    expect(s.state.slots[0]?.kept?.id).toBe(takeId);
    expect(s.do("host", { type: "start" })).toBe("ok");
    expect(s.state.shot?.slot).toBe(1);
  });

  it("goes to review after the last one", () => {
    const s = stepped();
    for (let slot = 1; slot < 4; slot++) s.readyAgain().capture();
    expect(s.state.phase).toBe("review");
  });

  it("never stops a Secret Pose, which would show what the other one did", () => {
    const s = session().toFraming();
    s.do("host", { type: "set-secret", secret: true });
    s.both({ type: "set-ready", ready: true });
    s.do("host", { type: "start" });
    s.capture();
    expect(s.state).toMatchObject({ phase: "shooting", shot: { slot: 1, follows: false } });
  });
});

describe("one photo after another", () => {
  it("leaves time to look at the last photo before getting ready for the next", () => {
    const s = session().toShooting("auto").capture().schedule();
    expect(s.state.shot).toMatchObject({ slot: 1, follows: true });
    expect(s.state.shot?.fireAt).toBe(s.now + 5_000 + 3_000 + 3_000);
  });
});

describe("delivery", () => {
  it("records the partner's half as delivered, once", () => {
    const s = session().toReview();
    const takeId = s.state.slots[0]?.kept?.id ?? "";
    expect(s.do("host", { type: "confirm-delivery", takeId })).toBe("ok");
    expect(s.state.slots[0]?.kept?.delivered).toEqual(["guest"]);
    const before = s.state;
    s.do("host", { type: "confirm-delivery", takeId });
    expect(s.state).toBe(before);
  });

  it("rejects a take that is no longer on the strip", () => {
    const s = session().toReview();
    expect(s.do("host", { type: "confirm-delivery", takeId: "gone" })).toBe("stale");
  });
});

describe("review", () => {
  it("replaces a photo only when both prefer the retake", () => {
    const s = session().toReview();
    s.retakeSlot(1);
    const takeId = s.challengerId(1);
    expect(s.state).toMatchObject({ phase: "review", shot: null });
    s.do("host", { type: "judge-retake", slot: 1, takeId, accept: true });
    expect(s.state.slots[1]?.kept?.id).not.toBe(takeId);
    s.do("guest", { type: "judge-retake", slot: 1, takeId, accept: true });
    expect(s.state.slots[1]).toMatchObject({
      kept: { id: takeId },
      challenger: null,
      challengerVotes: [],
      retakesUsed: 1,
    });
  });

  it("drops the retake as soon as one person prefers the original", () => {
    const s = session().toReview();
    const kept = s.state.slots[1]?.kept;
    s.retakeSlot(1);
    const takeId = s.challengerId(1);
    s.do("host", { type: "judge-retake", slot: 1, takeId, accept: true });
    s.do("guest", { type: "judge-retake", slot: 1, takeId, accept: false });
    expect(s.state.slots[1]).toMatchObject({ kept, challenger: null, challengerVotes: [] });
    expect(s.do("guest", { type: "judge-retake", slot: 1, takeId, accept: true })).toBe("stale");
  });

  it("allows three retakes per slot, and waits for a verdict between them", () => {
    const s = session().toReview();
    for (let i = 0; i < 3; i++) {
      expect(s.retakeSlot(0)).toBe("ok");
      expect(s.retakeSlot(0)).toBe("not-ready");
      const takeId = s.challengerId(0);
      s.do("guest", { type: "judge-retake", slot: 0, takeId, accept: false });
    }
    expect(s.retakeSlot(0)).toBe("no-retakes-left");
    expect(s.retakeSlot(3)).toBe("ok");
  });

  it("does not spend a retake on a failed exposure", () => {
    const s = session().toReview();
    const before = s.state.slots;
    s.do("guest", { type: "retake", slot: 2 });
    s.do("guest", { type: "report-capture", shotId: s.shotId, ok: false });
    expect(s.state).toMatchObject({ phase: "review", notice: "capture-failed" });
    expect(s.state.slots).toEqual(before);
  });

  it("needs both people present to retake", () => {
    const s = session().toReview();
    s.learn({ type: "disconnected", seat: "guest" });
    expect(s.retakeSlot(0)).toBe("not-ready");
  });

  it("does not move on while a retake is undecided", () => {
    const s = session().toReview();
    s.retakeSlot(0);
    expect(s.do("host", { type: "continue-to-decorate" })).toBe("not-ready");
  });
});

describe("decorating", () => {
  it("clears approval on any real change, and only then", () => {
    const s = session().toDecorating();
    const approve = () =>
      s.do("guest", {
        type: "approve-composition",
        compositionRevision: s.state.compositionRevision,
      });
    const changes: [Seat, RoomCommand][] = [
      ["host", { type: "set-frame", frame: "cherry-crush" }],
      ["host", { type: "set-film", film: "milk-tea" }],
      ["host", { type: "set-strength", strength: "light" }],
      ["host", { type: "set-date", shown: false }],
      ["host", { type: "set-first-strip", shown: true }],
      ["guest", { type: "set-city", city: "lisbon" }],
    ];
    for (const [seat, command] of changes) {
      approve();
      const revision = s.state.compositionRevision;
      expect(s.do(seat, command)).toBe("ok");
      expect(s.state).toMatchObject({ approvals: [], compositionRevision: revision + 1 });
      approve();
      expect(s.do(seat, command)).toBe("ok");
      expect(s.state).toMatchObject({ approvals: ["guest"], compositionRevision: revision + 1 });
    }
    expect(s.state.look).toEqual({
      frame: "cherry-crush",
      film: "milk-tea",
      strength: "light",
      showDate: false,
      firstStrip: true,
      cities: { host: null, guest: "lisbon" },
    });
  });

  it("refuses approval of a look that has since changed", () => {
    const s = session().toDecorating();
    const { compositionRevision } = s.state;
    s.do("host", { type: "set-frame", frame: "red-thread" });
    expect(s.do("guest", { type: "approve-composition", compositionRevision })).toBe("stale");
  });

  it("refuses approval until both phones hold every half", () => {
    const s = session().toReview();
    s.do("host", { type: "continue-to-decorate" });
    const { compositionRevision } = s.state;
    const approve = () => s.do("host", { type: "approve-composition", compositionRevision });
    expect(approve()).toBe("not-ready");
    s.deliverAll();
    expect(approve()).toBe("ok");
  });

  it("reveals to both at one moment once both approve", () => {
    const s = session().toDecorating();
    s.now = T0 + 60_000;
    s.approve();
    expect(s.state).toMatchObject({ phase: "finished", revealAt: T0 + 61_500 });
  });

  it("starts approval over after going back to review", () => {
    const s = session().toDecorating();
    const { compositionRevision } = s.state;
    s.do("host", { type: "approve-composition", compositionRevision });
    s.do("guest", { type: "back-to-review" });
    expect(s.state).toMatchObject({
      phase: "review",
      approvals: [],
      compositionRevision: compositionRevision + 1,
    });
  });
});

describe("sharing", () => {
  const request = { type: "request-sharing", medium: "strip" } as const;
  const answer = (approve: boolean) =>
    ({ type: "answer-sharing", medium: "strip", approve }) as const;

  it("needs a yes from the other person, per medium", () => {
    const s = session().toFinished();
    s.do("host", request);
    expect(s.state.sharing.strip).toEqual({ status: "requested", by: "host" });
    expect(s.do("host", answer(true))).toBe("not-allowed");
    expect(s.do("guest", answer(true))).toBe("ok");
    expect(s.state.sharing).toEqual({
      strip: { status: "approved" },
      gif: { status: "private" },
      reveal: { status: "private" },
    });
  });

  it("counts both people asking as agreement", () => {
    const s = session().toFinished();
    s.do("host", request);
    s.do("guest", request);
    expect(s.state.sharing.strip.status).toBe("approved");
  });

  it("after a no, lets only the person who said it ask again", () => {
    const s = session().toFinished();
    s.do("host", request);
    s.do("guest", answer(false));
    expect(s.state.sharing.strip).toEqual({ status: "declined", by: "guest" });
    expect(s.do("host", request)).toBe("not-allowed");
    expect(s.do("guest", request)).toBe("ok");
    expect(s.do("host", answer(true))).toBe("ok");
    expect(s.state.sharing.strip.status).toBe("approved");
  });

  it("lets either person withdraw everything, and only them reopen it", () => {
    const s = session().toFinished();
    s.do("host", request);
    s.do("guest", answer(true));
    expect(s.do("guest", { type: "keep-private" })).toBe("ok");
    expect(s.state.sharing).toEqual({
      strip: { status: "declined", by: "guest" },
      gif: { status: "declined", by: "guest" },
      reveal: { status: "declined", by: "guest" },
    });
    expect(s.do("host", request)).toBe("not-allowed");
    expect(s.do("guest", request)).toBe("ok");
  });

  it("does not let someone who was refused take over the no with keep-private", () => {
    const s = session().toFinished();
    s.do("host", request);
    s.do("guest", answer(false));
    s.do("host", { type: "keep-private" });
    expect(s.state.sharing.strip).toEqual({ status: "declined", by: "guest" });
    expect(s.do("host", request)).toBe("not-allowed");
  });

  it("leaves a finished strip alone while one of them is away, who could not approve another", () => {
    const s = session().toFinished();
    s.learn({ type: "disconnected", seat: "guest" });
    expect(s.do("host", { type: "edit-again" })).toBe("not-ready");
    expect(s.state.phase).toBe("finished");
  });

  it("starts over when the strip is edited again", () => {
    const s = session().toFinished();
    const { compositionRevision } = s.state;
    s.do("host", { type: "keep-private" });
    expect(s.do("guest", { type: "edit-again" })).toBe("ok");
    expect(s.state).toMatchObject({
      phase: "decorating",
      approvals: [],
      revealAt: null,
      compositionRevision: compositionRevision + 1,
      sharing: { strip: { status: "private" }, gif: { status: "private" } },
    });
  });
});

describe("what the other one is told", () => {
  const revision = (s: Session) => s.state.compositionRevision;
  const approveAs = (s: Session, seat: Seat) =>
    s.do(seat, { type: "approve-composition", compositionRevision: revision(s) });

  it("says who paused, and nothing once it goes on", () => {
    const s = session().toShooting().capture();
    s.do("guest", { type: "pause" });
    expect(s.state).toMatchObject({ notice: "paused", lastMove: { by: "guest", what: "paused" } });
    s.readyAgain();
    expect(s.state.lastMove).toBeNull();
  });

  it("says who wants a photo again, until it is taken", () => {
    const s = session().toReview();
    s.do("guest", { type: "retake", slot: 1 });
    expect(s.state).toMatchObject({ shot: { slot: 1 }, lastMove: { by: "guest", what: "retake" } });
    s.capture();
    expect(s.state.lastMove).toBeNull();
  });

  it("says who kept the earlier one", () => {
    const s = session().toReview();
    s.retakeSlot(1);
    const takeId = s.challengerId(1);
    s.do("host", { type: "judge-retake", slot: 1, takeId, accept: false });
    expect(s.state.lastMove).toEqual({ by: "host", what: "kept-earlier" });
  });

  it("says who went back to the photos, and who opened a finished strip again", () => {
    const s = session().toDecorating();
    s.do("guest", { type: "back-to-review" });
    expect(s.state.lastMove).toEqual({ by: "guest", what: "back-to-photos" });
    s.do("guest", { type: "continue-to-decorate" });
    expect(s.state.lastMove).toBeNull();
    s.approve();
    expect(s.state.lastMove).toBeNull();
    s.do("host", { type: "edit-again" });
    expect(s.state.lastMove).toEqual({ by: "host", what: "reopened" });
  });

  it("says who changed a strip the other had approved, until they approve again", () => {
    const s = session().toDecorating();
    s.do("host", { type: "set-frame", frame: "red-thread" });
    expect(s.state.lastMove).toBeNull();
    approveAs(s, "guest");
    s.do("host", { type: "set-frame", frame: "cherry-crush" });
    s.do("host", { type: "set-date", shown: false });
    approveAs(s, "host");
    expect(s.state.lastMove).toEqual({ by: "host", what: "changed" });
    approveAs(s, "guest");
    expect(s.state).toMatchObject({ phase: "finished", lastMove: null });
  });

  it("knows who is still looking at the photo just taken", () => {
    const s = session().toShooting("step").capture();
    const looking = () => [s.state.people.host?.looking, s.state.people.guest?.looking];
    expect(looking()).toEqual([true, true]);
    expect(s.do("host", { type: "done-looking" })).toBe("ok");
    expect(looking()).toEqual([false, true]);
    const before = s.state;
    s.do("host", { type: "done-looking" });
    expect(s.state).toBe(before);
    s.do("guest", { type: "set-ready", ready: true });
    expect(looking()).toEqual([false, false]);
  });

  it("reads rooms stored before any of this", () => {
    const s = session().toDecorating();
    const { lastMove: _, ...stored } = s.state;
    s.state = stored;
    expect(s.do("host", { type: "set-frame", frame: "red-thread" })).toBe("ok");
    s.approve();
    expect(s.state.phase).toBe("finished");
  });
});
