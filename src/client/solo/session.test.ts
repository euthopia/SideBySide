import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Camera, SoloSession } from "../booth/contracts.ts";
import { createSoloSession } from "./index.ts";

const LEAD_AND_COUNTDOWN = 1800 + 3000;
const SLACK = 10;

let session: SoloSession;
let capture: ReturnType<typeof vi.fn<Camera["capture"]>>;
let taken: Blob[];

beforeEach(() => {
  vi.useFakeTimers();
  taken = [];
  capture = vi.fn(async () => {
    const photo = new Blob([`photo ${taken.length}`]);
    taken.push(photo);
    return photo;
  });
  session = createSoloSession();
  session.useCamera({
    stream: new MediaStream(),
    facing: "front",
    mirrored: true,
    capture,
    stop: vi.fn(),
  });
});
afterEach(() => {
  session.dispose();
  vi.useRealTimers();
});

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const oneShot = () => wait(LEAD_AND_COUNTDOWN + SLACK);

async function shootStrip() {
  session.start();
  for (let shot = 0; shot < 4; shot++) await oneShot();
}

describe("a strip", () => {
  it("shoots four photos in a row after one start", async () => {
    session.start();
    expect(session.get().shot).toMatchObject({ slot: 0 });
    await wait(LEAD_AND_COUNTDOWN - 1);
    expect(capture).not.toHaveBeenCalled();
    await wait(SLACK);
    expect(session.get()).toMatchObject({ phase: "shooting", shot: { slot: 1 } });

    for (let shot = 0; shot < 3; shot++) await oneShot();
    expect(session.get()).toMatchObject({ phase: "review", shot: null });
    expect(session.get().photos).toEqual(taken);
    expect(capture).toHaveBeenCalledWith({ aspect: 4 / 3, height: 1080 });
  });

  it("uses the chosen countdown", async () => {
    session.setCountdown(10);
    session.start();
    await wait(1800 + 9999);
    expect(capture).not.toHaveBeenCalled();
    await wait(SLACK);
    expect(capture).toHaveBeenCalledOnce();
  });

  it("keeps finished photos across a pause and carries on from the next slot", async () => {
    session.start();
    await oneShot();
    session.pause();
    await wait(60_000);
    expect(capture).toHaveBeenCalledOnce();
    expect(session.get()).toMatchObject({ phase: "framing", shot: null });
    expect(session.get().photos[0]).toBe(taken[0]);

    session.start();
    expect(session.get().shot).toMatchObject({ slot: 1 });
  });

  it("discards an exposure that finishes after a pause", async () => {
    let finish: (photo: Blob) => void = () => undefined;
    capture.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    session.start();
    await oneShot();
    session.pause();
    finish(new Blob(["late"]));
    await wait(0);
    expect(session.get().photos).toEqual([null, null, null, null]);
  });

  it("returns to framing and says so when a capture fails", async () => {
    capture.mockRejectedValueOnce(new Error("camera gone"));
    session.start();
    await oneShot();
    expect(session.get()).toMatchObject({ phase: "framing", captureFailed: true });
    session.start();
    expect(session.get()).toMatchObject({ phase: "shooting", captureFailed: false });
  });
});

describe("a retake", () => {
  beforeEach(shootStrip);

  it("leaves the kept photo in place until the retake is judged", async () => {
    session.retake(2);
    await oneShot();
    const { photos, challenger, phase } = session.get();
    expect(phase).toBe("review");
    expect(photos[2]).toBe(taken[2]);
    expect(challenger).toEqual({ slot: 2, photo: taken[4] });

    session.continueToDecorate();
    expect(session.get().phase).toBe("review");
    session.judgeRetake(true);
    expect(session.get().photos[2]).toBe(taken[4]);
    expect(session.get().challenger).toBeNull();
  });

  it("is limited to three per slot, and a paused one is not counted", async () => {
    session.retake(0);
    session.pause();
    expect(session.get()).toMatchObject({ phase: "review", retakesUsed: [0, 0, 0, 0] });

    for (let used = 0; used < 3; used++) {
      session.retake(0);
      await oneShot();
      session.judgeRetake(false);
    }
    session.retake(0);
    expect(session.get()).toMatchObject({ phase: "review", retakesUsed: [3, 0, 0, 0] });
    expect(session.get().photos[0]).toBe(taken[0]);
    session.retake(1);
    expect(session.get().phase).toBe("shooting");
  });
});

describe("decorating", () => {
  beforeEach(shootStrip);

  it("moves through decorating and finishing, and back to edit", () => {
    session.continueToDecorate();
    session.setLook({ frame: "cherry-crush" });
    session.finish();
    session.setLook({ frame: "red-thread" });
    expect(session.get()).toMatchObject({
      phase: "finished",
      look: { frame: "cherry-crush", showDate: true },
    });
    session.editAgain();
    session.backToReview();
    expect(session.get().phase).toBe("review");
  });

  it("starts over with an empty strip but the same settings", () => {
    session.setCountdown(5);
    session.startOver();
    expect(session.get()).toMatchObject({
      phase: "framing",
      photos: [null, null, null, null],
      countdown: 5,
    });
  });
});

describe("six photos", () => {
  it("takes six in a row, each with its own pose, and starts over with six", async () => {
    const before = session.get().prompts;
    session.setShots(6);
    expect(session.get().prompts.slice(0, 4)).toEqual(before);
    expect(new Set(session.get().prompts).size).toBe(6);
    session.start();
    for (let shot = 0; shot < 6; shot++) await oneShot();
    expect(session.get()).toMatchObject({ phase: "review", photos: taken });
    expect(taken).toHaveLength(6);
    session.continueToDecorate();
    session.startOver();
    expect(session.get().photos).toEqual(Array(6).fill(null));
  });

  it("can’t change once a photo is taken, so none is lost", async () => {
    session.start();
    await oneShot();
    session.pause();
    session.setShots(6);
    expect(session.get().photos).toEqual([taken[0], null, null, null]);
  });
});

describe("prompts", () => {
  it("replaces only the skipped prompt, with one not already on the strip", () => {
    const before = session.get().prompts;
    session.skipPrompt(1);
    const after = session.get().prompts;
    expect(before).not.toContain(after[1]);
    expect([after[0], after[2], after[3]]).toEqual([before[0], before[2], before[3]]);
  });

  it("keeps the prompts of finished photos when the mood changes", async () => {
    session.start();
    await oneShot();
    session.pause();
    const [first] = session.get().prompts;
    session.setMood("chaotic");
    const { prompts } = session.get();
    expect(prompts[0]).toBe(first);
    expect(new Set(prompts).size).toBe(4);
  });
});
