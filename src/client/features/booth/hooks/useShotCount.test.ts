import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useShotCount } from "./useShotCount.ts";

const now = () => Date.now();

describe("useShotCount", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows the pose first, then each number, then the shutter", () => {
    const fireAt = Date.now() + 4_800;
    const { result } = renderHook(() => useShotCount(fireAt, 3, now));
    expect(result.current).toEqual({ kind: "pose" });

    const seen = [1_800, 1_000, 1_000, 1_000].map((wait) => {
      act(() => void vi.advanceTimersByTime(wait));
      return result.current;
    });
    expect(seen).toEqual([
      { kind: "count", seconds: 3 },
      { kind: "count", seconds: 2 },
      { kind: "count", seconds: 1 },
      { kind: "taken" },
    ]);
  });

  it("waits on the pose until both phones have the shot", () => {
    const { result } = renderHook(() => useShotCount(null, 3, now));
    act(() => void vi.advanceTimersByTime(10_000));
    expect(result.current).toEqual({ kind: "pose" });
  });
});
