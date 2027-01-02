import { describe, expect, it } from "vitest";
import { columnsFor } from "./month.ts";

describe("a month on one sheet", () => {
  it("never needs more than seven rows, whatever the month", () => {
    for (let days = 1; days <= 31; days += 1) {
      expect(Math.ceil(days / columnsFor(days))).toBeLessThanOrEqual(7);
    }
  });
});
