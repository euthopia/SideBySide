import { describe, expect, it } from "vitest";
import { printKeyframes } from "./printer-motion.ts";

const percentOut = (frame: Keyframe) => Number(/, (-?[\d.]+)%/.exec(String(frame.transform))?.[1]);

describe("printKeyframes", () => {
  const frames = printKeyframes();

  it("starts inside the slot and ends fully out", () => {
    expect(percentOut(frames[0] ?? {})).toBe(-100);
    expect(percentOut(frames.at(-1) ?? {})).toBe(0);
  });

  it("only ever feeds paper forwards, in time order", () => {
    for (const [index, frame] of frames.entries()) {
      const next = frames[index + 1];
      if (!next) continue;
      expect(Number(next.offset)).toBeGreaterThanOrEqual(Number(frame.offset));
      expect(percentOut(next)).toBeGreaterThanOrEqual(percentOut(frame));
    }
  });
});
