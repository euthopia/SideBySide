import { describe, expect, it } from "vitest";
import { firstTitle } from "./CoverChoices.tsx";

describe("the title a cover starts with", () => {
  it("speaks of four sides only when that is what somebody took", () => {
    expect(firstTitle({ mood: "four-sides", group: false })).toBe("Four sides of me");
    expect(firstTitle({ mood: "sweet", group: false })).toBe("Main character");
  });

  it("is not about one person when there are more", () => {
    expect(firstTitle({ mood: "four-sides", group: true })).toBe("Weekend edition");
  });
});
