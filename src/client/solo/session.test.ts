import { DARES } from "@shared/booth/dares.ts";
import { PROMPTS } from "@shared/booth/prompts.ts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Camera, SoloSession } from "../booth/contracts.ts";
import { createSoloSession } from "./index.ts";

const LEAD_AND_COUNTDOWN = 3000 + 3000;
const SLACK = 10;
/** How long "auto" shows each photo. */
const LOOK = 3000;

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
const nextShot = () => wait(LOOK + LEAD_AND_COUNTDOWN + SLACK);

async function shootStrip() {
  session.start("auto");
  await oneShot();
  for (let shot = 1; shot < 4; shot++) await nextShot();
}

describe("a strip", () => {
  it("shoots four photos in a row after one start", async () => {
    session.start("auto");
    expect(session.get().shot).toMatchObject({ slot: 0 });
    await wait(LEAD_AND_COUNTDOWN - 1);
    expect(capture).not.toHaveBeenCalled();
    await wait(SLACK);
    expect(session.get()).toMatchObject({ phase: "framing", check: { slot: 0 }, shot: null });
    await wait(LOOK);
    expect(session.get()).toMatchObject({ phase: "shooting", check: null, shot: { slot: 1 } });

    await oneShot();
    for (let shot = 2; shot < 4; shot++) await nextShot();
    expect(session.get()).toMatchObject({ phase: "review", shot: null });
    expect(session.get().photos).toEqual(taken);
    expect(capture).toHaveBeenCalledWith({ aspect: 4 / 3, height: 1920 });
  });

  it("uses the chosen countdown", async () => {
    session.setCountdown(10);
    session.start("auto");
    await wait(3000 + 9999);
    expect(capture).not.toHaveBeenCalled();
    await wait(SLACK);
    expect(capture).toHaveBeenCalledOnce();
  });

  it("keeps finished photos across a pause and carries on from the next slot", async () => {
    session.start("auto");
    await oneShot();
    session.pause();
    await wait(60_000);
    expect(capture).toHaveBeenCalledOnce();
    expect(session.get()).toMatchObject({ phase: "framing", shot: null });
    expect(session.get().photos[0]).toBe(taken[0]);

    session.start("auto");
    expect(session.get().shot).toMatchObject({ slot: 1 });
  });

  it("discards an exposure that finishes after a pause", async () => {
    let finish: (photo: Blob) => void = () => undefined;
    capture.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    session.start("auto");
    await oneShot();
    session.pause();
    finish(new Blob(["late"]));
    await wait(0);
    expect(session.get().photos).toEqual([null, null, null, null]);
  });

  it("takes the photo on a busy phone, but not on one that slept through it", async () => {
    const clock = vi.spyOn(performance, "now");
    const startedAt = performance.now();
    session.start("step");
    clock.mockReturnValue(startedAt + LEAD_AND_COUNTDOWN + 1_500);
    await wait(LEAD_AND_COUNTDOWN);
    expect(session.get().photos[0]).toBe(taken[0]);

    session.retake(0);
    clock.mockReturnValue(startedAt + 60_000);
    await wait(LEAD_AND_COUNTDOWN);
    expect(session.get()).toMatchObject({ captureFailed: true });
    clock.mockRestore();
  });

  it("returns to framing and says so when a capture fails", async () => {
    capture.mockRejectedValueOnce(new Error("camera gone"));
    session.start("auto");
    await oneShot();
    expect(session.get()).toMatchObject({ phase: "framing", captureFailed: true });
    session.start("auto");
    expect(session.get()).toMatchObject({ phase: "shooting", captureFailed: false });
  });
});

describe("one photo at a time", () => {
  beforeEach(async () => {
    session.start("step");
    await oneShot();
  });

  it("waits on each photo for as long as somebody likes, then lines up again", async () => {
    await wait(60_000);
    expect(session.get()).toMatchObject({ phase: "framing", check: { slot: 0, until: null } });
    session.keep();
    await wait(60_000);
    expect(session.get()).toMatchObject({ phase: "framing", check: null });
    expect(capture).toHaveBeenCalledOnce();
  });

  it("takes the photo on show again without losing the first take", async () => {
    session.retake(0);
    await oneShot();
    expect(session.get()).toMatchObject({
      phase: "framing",
      challenger: { slot: 0, photo: taken[1] },
    });
    expect(session.get().photos[0]).toBe(taken[0]);
    session.judgeRetake(false);
    expect(session.get()).toMatchObject({ phase: "framing", challenger: null, check: null });
    expect(session.get().photos).toEqual([taken[0], null, null, null]);
  });
});

describe("going on by itself", () => {
  beforeEach(async () => {
    session.start("auto");
    await oneShot();
  });

  it("holds a photo that somebody pauses on, and goes on when they keep it", async () => {
    session.pause();
    await wait(60_000);
    expect(session.get()).toMatchObject({ check: { slot: 0, until: null }, shot: null });
    session.keep();
    expect(session.get()).toMatchObject({ phase: "shooting", shot: { slot: 1 } });
  });

  it("stops for a retake, and waits to be started again", async () => {
    session.retake(0);
    await oneShot();
    session.judgeRetake(true);
    await wait(60_000);
    expect(session.get()).toMatchObject({ phase: "framing", shot: null, check: null });
    expect(session.get().photos[0]).toBe(taken[1]);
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

  it("can be had as often as somebody likes, and a paused one changes nothing", async () => {
    session.retake(0);
    session.pause();
    expect(session.get()).toMatchObject({ phase: "review", challenger: null });
    for (let attempt = 0; attempt < 6; attempt++) {
      session.retake(0);
      await oneShot();
      session.judgeRetake(false);
    }
    expect(session.get().photos[0]).toBe(taken[0]);
    session.retake(0);
    expect(session.get().phase).toBe("shooting");
  });

  it("is still possible once the strip is finished", () => {
    session.continueToDecorate();
    session.finish();
    session.backToReview();
    session.retake(3);
    expect(session.get()).toMatchObject({ phase: "shooting", shot: { slot: 3 } });
  });
});

describe("somebody’s own photos", () => {
  const closed = vi.fn();
  /** A picture file, as far as this environment can tell: its text says how large it is. */
  const picture = (width: number, height: number) => new Blob([`${width}x${height}`]);

  beforeEach(() => {
    closed.mockClear();
    vi.stubGlobal("createImageBitmap", async (file: Blob) => {
      const [width, height] = (await file.text()).split("x").map(Number);
      if (!width || !height) throw new Error("Not a picture");
      return { width, height, close: closed };
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function toBlob(
      this: HTMLCanvasElement,
      done,
    ) {
      done(new Blob([`cut ${this.width}x${this.height}`]));
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("go where there is no photo yet, and the camera does the rest", async () => {
    session.start("step");
    await oneShot();
    session.keep();
    await session.addPhotos([picture(4000, 3000), picture(3000, 4000)]);
    const { photos, check, shape } = session.get();
    expect(photos[0]).toBe(taken[0]);
    expect(await photos[1]?.text()).toBe("cut 2560x1920");
    expect(photos[3]).toBeNull();
    expect({ check, shape }).toEqual({ check: { slot: 2, until: null }, shape: "landscape" });
    session.keep();
    session.start("step");
    await oneShot();
    expect(session.get().phase).toBe("review");
  });

  it("turn an empty strip the way they are all turned", async () => {
    await session.addPhotos([1, 2, 3, 4].map(() => picture(3000, 4000)));
    expect(session.get()).toMatchObject({ phase: "review", shape: "portrait" });
    expect(await session.get().photos[3]?.text()).toBe("cut 1440x1920");
  });

  it("follow the shape somebody chose, whichever way up they are", async () => {
    session.setShape("portrait");
    await session.addPhotos([picture(4000, 3000)]);
    expect(session.get().shape).toBe("portrait");
    expect(await session.get().photos[0]?.text()).toBe("cut 1440x1920");
  });

  it("are open one at a time, because a phone can’t hold several", async () => {
    let open = 0;
    let most = 0;
    vi.stubGlobal("createImageBitmap", async () => {
      open += 1;
      most = Math.max(most, open);
      return { width: 8000, height: 6000, close: () => (open -= 1) };
    });
    await session.addPhotos([1, 2, 3, 4].map(() => picture(8000, 6000)));
    expect({ open, most }).toEqual({ open: 0, most: 1 });
  });

  it("can take the place of one photo, once somebody has compared them", async () => {
    await shootStrip();
    await session.addPhotos([picture(4000, 3000)], 1);
    expect(session.get()).toMatchObject({ challenger: { slot: 1 } });
    session.judgeRetake(true);
    expect(await session.get().photos[1]?.text()).toBe("cut 2560x1920");
  });

  it("change nothing when one can’t be opened", async () => {
    const files = [picture(3000, 4000), new Blob(["a letter"])];
    await expect(session.addPhotos(files)).rejects.toThrow();
    expect(session.get()).toMatchObject({ shape: "landscape", photos: [null, null, null, null] });
    expect(closed).toHaveBeenCalledOnce();
  });
});

describe("the shape of the photos", () => {
  it("is what the camera is asked for", async () => {
    session.setShape("portrait");
    session.start("step");
    await oneShot();
    expect(capture).toHaveBeenCalledWith(expect.objectContaining({ aspect: 3 / 4 }));
  });

  it("can’t change once a photo is taken, and stays for the next strip", async () => {
    session.setShape("portrait");
    session.start("step");
    await oneShot();
    session.keep();
    session.setShape("landscape");
    expect(session.get().shape).toBe("portrait");
    session.startOver();
    expect(session.get().shape).toBe("portrait");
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
    session.start("auto");
    await oneShot();
    for (let shot = 1; shot < 6; shot++) await nextShot();
    expect(session.get()).toMatchObject({ phase: "review", photos: taken });
    expect(taken).toHaveLength(6);
    session.continueToDecorate();
    session.startOver();
    expect(session.get().photos).toEqual(Array(6).fill(null));
  });

  it("can’t change once a photo is taken, so none is lost", async () => {
    session.start("auto");
    await oneShot();
    session.pause();
    session.setShots(6);
    expect(session.get().photos).toEqual([taken[0], null, null, null]);
  });
});

describe("four sides of somebody", () => {
  const sides = () =>
    session.get().prompts.map((id) => PROMPTS.find((prompt) => prompt.id === id)?.mood);

  beforeEach(() => session.setMood("four-sides"));

  it("asks for a different side in each photo, and starts round again for six", () => {
    expect(sides()).toEqual(["sweet", "cool", "chaotic", "nostalgic"]);
    session.setShots(6);
    expect(sides()).toEqual(["sweet", "cool", "chaotic", "nostalgic", "sweet", "cool"]);
    expect(new Set(session.get().prompts).size).toBe(6);
  });

  it("offers another pose of the same side", () => {
    const [, before] = session.get().prompts;
    session.skipPrompt(1);
    expect(session.get().prompts[1]).not.toBe(before);
    expect(sides()[1]).toBe("cool");
  });
});

describe("dares somebody drew", () => {
  const hand = ["penguins", "rollercoaster", "family-portrait", "octopus"];
  const refused = ["stadium-wave", "silent-disco"];
  const companies = () =>
    session.get().prompts.map((id) => DARES.find((dare) => dare.id === id)?.company);

  beforeEach(() => {
    session.dispose();
    session = createSoloSession({
      dares: { company: "crowd", hand, dealt: [...hand, ...refused] },
    });
  });

  it("are shot in the order of the cards, by however many they were drawn for", () => {
    expect(session.get()).toMatchObject({
      prompts: hand,
      dares: { company: "crowd" },
      group: true,
    });
    const alone = createSoloSession({ dares: { company: "one", hand: [], dealt: [] } });
    expect(alone.get().group).toBe(false);
  });

  it("are swapped for other dares, never for a pose", () => {
    session.skipPrompt(1);
    expect(hand).not.toContain(session.get().prompts[1]);
    session.setShots(6);
    expect(new Set(session.get().prompts).size).toBe(6);
    expect(new Set(companies())).toEqual(new Set(["crowd"]));
  });

  it("are all new for another strip", () => {
    session.startOver();
    for (const id of session.get().prompts) expect([...hand, ...refused]).not.toContain(id);
    expect(new Set(companies())).toEqual(new Set(["crowd"]));
  });

  it("stay whatever else is chosen, because they come out of no mood", () => {
    session.setMood("cool");
    session.setGroup(false);
    expect(session.get()).toMatchObject({ prompts: hand, group: true });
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
    session.start("auto");
    await oneShot();
    session.pause();
    const [first] = session.get().prompts;
    session.setMood("chaotic");
    const { prompts } = session.get();
    expect(prompts[0]).toBe(first);
    expect(new Set(prompts).size).toBe(4);
  });
});
