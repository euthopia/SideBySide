import { CITIES } from "@shared/booth/cities.ts";
import { zoneOf } from "@shared/booth/city-zones.ts";
import { describe, expect, it } from "vitest";
import { newSecret } from "../sealed/index.ts";
import { daysUntil, openVisit, sealVisit } from "./visit.ts";

describe("the next visit", () => {
  it("counts by the calendar of the city they meet in", () => {
    // Still the 1st in New York, already the 2nd in Seoul.
    const now = new Date("2027-01-02T03:00:00Z");
    expect(daysUntil({ day: "2027-01-10", city: "new-york" }, now)).toBe(9);
    expect(daysUntil({ day: "2027-01-10", city: "seoul" }, now)).toBe(8);
    expect(daysUntil({ day: "2027-01-01", city: "seoul" }, now)).toBe(-1);
  });

  it("knows the clock of every city on the list", () => {
    for (const { id } of CITIES) {
      const timeZone = zoneOf(id);
      expect(timeZone, id).not.toBeNull();
      expect(() => new Intl.DateTimeFormat("en", { timeZone: timeZone ?? "" })).not.toThrow();
    }
  });

  it("is sealed, and anything unreadable is simply no visit", async () => {
    const secret = await newSecret();
    const visit = { day: "2027-02-14", city: "london" };
    const sealed = await sealVisit(visit, secret);
    expect(sealed).not.toContain("london");
    expect(await openVisit(sealed, secret)).toEqual(visit);
    expect(await openVisit(sealed, await newSecret())).toBeNull();
    expect(await openVisit(null, secret)).toBeNull();
  });
});
