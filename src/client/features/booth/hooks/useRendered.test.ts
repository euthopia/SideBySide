import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useRendered } from "./useRendered.ts";

afterEach(cleanup);

it("finishes what it is drawing, and then draws only the newest", async () => {
  const waiting: ((blob: Blob) => void)[] = [];
  const draw = () => vi.fn(() => new Promise<Blob>((resolve) => waiting.push(resolve)));
  const draws = [draw(), draw(), draw()];
  const { result, rerender } = renderHook(({ at }) => useRendered(draws[at] ?? null), {
    initialProps: { at: 0 },
  });
  await act(async () => undefined);
  rerender({ at: 1 });
  rerender({ at: 2 });
  await act(async () => undefined);
  expect(draws.map((one) => one.mock.calls.length)).toEqual([1, 0, 0]);

  await act(async () => waiting[0]?.(new Blob(["old"])));
  expect(draws.map((one) => one.mock.calls.length)).toEqual([1, 0, 1]);
  expect(result.current.blob).toBeNull();

  const newest = new Blob(["newest"]);
  await act(async () => waiting[1]?.(newest));
  expect(result.current).toMatchObject({ status: "ready", blob: newest });
});
