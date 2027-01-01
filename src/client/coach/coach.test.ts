import { describe, expect, it } from "vitest";
import { type Advice, adviseOn } from "./advice.ts";
import { type Body, bodyFrom } from "./body.ts";
import { markFor } from "./mark.ts";
import { Steady } from "./steady.ts";

const PLAIN = "match-eye-level";
const HEART = "half-a-heart";

/** Someone exactly on the plain mark of the left half. */
const centred: Body = { eyes: { x: 1 / 3, y: 0.38 }, headHeight: 0.36, hands: [] };
const fresh = (body: Body | null, mark = markFor(PLAIN, "left")) => adviseOn(body, mark, false);

describe("reading a body", () => {
  const landmarks = (changes: Record<number, { x: number; y: number; visibility: number }>) =>
    Array.from({ length: 33 }, (_, index) => changes[index] ?? { x: 0, y: 0, visibility: 0 });
  const face = {
    2: { x: 0.6, y: 0.4, visibility: 1 },
    5: { x: 0.4, y: 0.4, visibility: 1 },
    9: { x: 0.55, y: 0.5, visibility: 1 },
    10: { x: 0.45, y: 0.5, visibility: 1 },
  };

  it("measures in frame heights, whatever the shape of the frame", () => {
    const body = bodyFrom(landmarks(face), 2 / 3);
    expect(body?.eyes.x).toBeCloseTo(0.333);
    expect(body?.eyes.y).toBeCloseTo(0.4);
    expect(body?.headHeight).toBeCloseTo(0.3226);
  });

  it("finds nobody when a face is hidden, and ignores hands outside the picture", () => {
    expect(bodyFrom(landmarks({}), 1)).toBeNull();
    const hands = {
      19: { x: 0.5, y: 0.7, visibility: 0.9 },
      20: { x: 0.5, y: 1.2, visibility: 0.9 },
    };
    expect(bodyFrom(landmarks({ ...face, ...hands }), 1)?.hands).toEqual([{ x: 0.5, y: 0.7 }]);
  });
});

describe("the coach's advice", () => {
  it.each<[string, Body | null, Advice]>([
    ["nobody there", null, "step-in"],
    ["on the mark", centred, "in-place"],
    ["far away", { ...centred, headHeight: 0.2 }, "closer"],
    ["too near", { ...centred, headHeight: 0.6 }, "further"],
    ["low in the picture", { ...centred, eyes: { x: 1 / 3, y: 0.6 } }, "up"],
    ["high in the picture", { ...centred, eyes: { x: 1 / 3, y: 0.15 } }, "down"],
    ["by the outside edge", { ...centred, eyes: { x: 0.1, y: 0.38 } }, "to-line"],
    ["over the line", { ...centred, eyes: { x: 0.6, y: 0.38 } }, "from-line"],
  ])("for someone %s", (_, body, advice) => {
    expect(fresh(body)).toBe(advice);
  });

  it("knows which way the line is from the right half, and that one phone has none", () => {
    const leftwards = { ...centred, eyes: { x: 0.1, y: 0.38 } };
    expect(fresh(leftwards, markFor(PLAIN, "right"))).toBe("from-line");
    expect(fresh(leftwards, markFor(PLAIN, "whole"))).toBe("to-middle");
  });

  it("brings a hand to the seam for a pose that meets there", () => {
    const mark = markFor(HEART, "left");
    const posed: Body = { eyes: { x: 110 / 300, y: 80 / 300 }, headHeight: 0.36, hands: [] };
    const withHand = (x: number, y: number) => fresh({ ...posed, hands: [{ x, y }] }, mark);
    expect(fresh(posed, mark)).toBe("show-hand");
    expect(withHand(0.2, 0.55)).toBe("hand-to-line");
    expect(withHand(0.62, 0.9)).toBe("hand-up");
    expect(withHand(0.62, 0.2)).toBe("hand-down");
    expect(withHand(0.62, 0.55)).toBe("in-place");
  });

  it("lets someone who is in place sway a little", () => {
    const swayed = { ...centred, eyes: { x: 1 / 3, y: 0.49 } };
    expect(adviseOn(swayed, markFor(PLAIN, "left"), false)).toBe("up");
    expect(adviseOn(swayed, markFor(PLAIN, "left"), true)).toBe("in-place");
  });
});

describe("marks", () => {
  it("mirror each other across the line", () => {
    const left = markFor(HEART, "left");
    const right = markFor(HEART, "right");
    expect(right.head.y).toBe(left.head.y);
    expect(right.head.height).toBe(left.head.height);
    expect(left.head.x + right.head.x).toBeCloseTo(2 / 3);
  });
});

describe("steadying", () => {
  it("speaks at once, then changes its mind only when two readings in a row agree", () => {
    const steady = new Steady<Advice>();
    expect(steady.take("closer")).toBe("closer");
    expect(steady.take("up")).toBe("closer");
    expect(steady.take("closer")).toBe("closer");
    expect(steady.take("up")).toBe("closer");
    expect(steady.take("up")).toBe("up");
  });
});
