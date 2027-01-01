import { describe, expect, it } from "vitest";
import {
  CITIES,
  type City,
  describeDistance,
  distanceKm,
  findCity,
  searchCities,
} from "./cities.ts";

function city(id: string): City {
  const found = findCity(id);
  if (!found) throw new Error(`No city ${id}`);
  return found;
}

const idsOf = (cities: readonly City[]) => cities.map(({ id }) => id);

describe("the city list", () => {
  it("has unique ids and plausible coordinates", () => {
    expect(new Set(idsOf(CITIES)).size).toBe(CITIES.length);
    for (const { lat, lon } of CITIES) {
      expect(Math.abs(lat)).toBeLessThan(70);
      expect(Math.abs(lon)).toBeLessThanOrEqual(180);
    }
  });

  it("returns null for an unknown id", () => {
    expect(findCity("atlantis")).toBeNull();
  });
});

describe("searching", () => {
  it("ignores accents and case", () => {
    expect(idsOf(searchCities("SAO p", 5))).toEqual(["sao-paulo"]);
    expect(idsOf(searchCities("zürich", 5))).toEqual(["zurich"]);
    expect(idsOf(searchCities("xian", 5))).toEqual(["xian"]);
  });

  it("puts names that start with the query first, then later words", () => {
    const ids = idsOf(searchCities("lu", 5));
    expect(ids).toEqual(["kuala-lumpur"]);
    const santo = idsOf(searchCities("san", 10));
    expect(santo.slice(0, 3)).toEqual(["sandakan", "san-francisco", "san-diego"]);
  });

  it("finds cities by country after those matching by name", () => {
    const ids = idsOf(searchCities("singapore", 5));
    expect(ids).toEqual(["singapore"]);
    expect(idsOf(searchCities("south korea", 3))).toEqual(["seoul", "busan", "incheon"]);
  });

  it("respects the limit and returns nothing for an empty query", () => {
    expect(searchCities("a", 3)).toHaveLength(3);
    expect(searchCities("  ", 3)).toEqual([]);
  });
});

describe("distance", () => {
  // Published great-circle distances between city centres.
  it.each([
    ["kuala-lumpur", "london", 10_550],
    ["new-york", "london", 5_570],
    ["tokyo", "seoul", 1_160],
    ["sydney", "los-angeles", 12_070],
  ])("%s to %s is about %i km", (from, to, expected) => {
    const km = distanceKm(city(from), city(to));
    expect(Math.abs(km - expected)).toBeLessThan(25);
    expect(distanceKm(city(to), city(from))).toBeCloseTo(km, 6);
  });

  it("describes it rounded to ten kilometres", () => {
    expect(describeDistance("kuala-lumpur", "london")).toBe("about 10,550 km apart");
    expect(describeDistance("kuala-lumpur", "petaling-jaya")).toBe("about 10 km apart");
  });

  it("says nothing when a city is hidden, unknown or shared", () => {
    expect(describeDistance(null, "london")).toBeNull();
    expect(describeDistance("london", "atlantis")).toBeNull();
    expect(describeDistance("london", "london")).toBeNull();
  });
});
