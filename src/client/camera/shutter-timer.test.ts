import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fireAt } from "./shutter-timer.ts";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const now = () => performance.now();

it("fires within a few milliseconds of the target, never early", () => {
  const fired = vi.fn();
  fireAt(now, now() + 4800, fired);

  vi.advanceTimersByTime(4799);
  expect(fired).not.toHaveBeenCalled();
  vi.advanceTimersByTime(5);
  expect(fired).toHaveBeenCalledOnce();
  expect(fired.mock.calls[0]?.[0]).toBeLessThan(5);
});

it("follows the clock when its estimate improves during the countdown", () => {
  let correction = 0;
  const fired = vi.fn();
  fireAt(() => now() + correction, now() + 1000, fired);

  vi.advanceTimersByTime(500);
  correction = -40;
  vi.advanceTimersByTime(530);
  expect(fired).not.toHaveBeenCalled();
  vi.advanceTimersByTime(15);
  expect(fired).toHaveBeenCalledOnce();
});

it("never fires once cancelled", () => {
  const fired = vi.fn();
  const cancel = fireAt(now, now() + 1000, fired);
  vi.advanceTimersByTime(995);
  cancel();
  vi.advanceTimersByTime(1000);
  expect(fired).not.toHaveBeenCalled();
});

it("reports how late it was when the target has already passed", () => {
  const fired = vi.fn();
  fireAt(now, now() - 700, fired);
  vi.advanceTimersByTime(5);
  expect(fired.mock.calls[0]?.[0]).toBeGreaterThanOrEqual(700);
});
