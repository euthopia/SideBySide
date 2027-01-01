import { expect, it } from "vitest";
import { ClockEstimate } from "./clock-estimate.ts";

/** A round trip against a server whose clock is exactly `offset` ahead. */
const roundTrip = (offset: number, sentAt: number, out: number, back: number) => ({
  sentAt,
  serverTime: sentAt + out + offset,
  receivedAt: sentAt + out + back,
});

it("has no opinion before the first round trip", () => {
  expect(new ClockEstimate().offset).toBeNull();
});

it("trusts quick round trips over slow, lopsided ones", () => {
  const clock = new ClockEstimate();
  clock.add(roundTrip(5000, 0, 900, 20));
  clock.add(roundTrip(5000, 1000, 20, 20));
  clock.add(roundTrip(5000, 2000, 600, 30));
  clock.add(roundTrip(5000, 3000, 22, 20));
  clock.add(roundTrip(5000, 4000, 20, 24));
  expect(Math.abs((clock.offset ?? 0) - 5000)).toBeLessThan(5);
});

it("starts again when the phone's own clock has jumped, as after sleep", () => {
  const clock = new ClockEstimate();
  for (let i = 0; i < 5; i++) clock.add(roundTrip(5000, i * 100, 10, 10));
  clock.add(roundTrip(65_000, 1000, 40, 40));
  expect(clock.offset).toBe(65_000);
});

it("lets old samples go so slow drift is followed", () => {
  const clock = new ClockEstimate();
  for (let i = 0; i < 5; i++) clock.add(roundTrip(5000, i * 100, 5, 5));
  for (let i = 0; i < 40; i++) clock.add(roundTrip(5015, 60_000 + i * 20_000, 20, 20));
  expect(clock.offset).toBe(5015);
});
