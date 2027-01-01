import { CITIES, type City } from "./cities.data.ts";

export { CITIES, type City } from "./cities.data.ts";

const EARTH_RADIUS_KM = 6371;
/** City centres are only approximately where two people are, so finer figures would be false. */
const DISPLAY_STEP_KM = 10;

const citiesById = new Map(CITIES.map((city) => [city.id, city]));

export const findCity = (id: string): City | null => citiesById.get(id) ?? null;

const SEARCH_INDEX = CITIES.map((city) => ({
  city,
  name: foldText(city.name),
  country: foldText(city.country),
}));

/**
 * Matches ignoring case and accents. Names that start with the query come first, then names with a
 * later word that does, then cities in a matching country. An empty query matches nothing.
 */
export function searchCities(query: string, limit: number): City[] {
  const wanted = foldText(query);
  if (wanted === "") return [];
  const startsWord = (text: string) => text.startsWith(wanted) || text.includes(` ${wanted}`);

  const tiers = [
    SEARCH_INDEX.filter(({ name }) => name.startsWith(wanted)),
    SEARCH_INDEX.filter(({ name }) => !name.startsWith(wanted) && startsWord(name)),
    SEARCH_INDEX.filter(({ name, country }) => !startsWord(name) && startsWord(country)),
  ];
  return tiers
    .flat()
    .slice(0, limit)
    .map(({ city }) => city);
}

/** Great-circle distance by the haversine formula. */
export function distanceKm(a: City, b: City): number {
  const latA = toRadians(a.lat);
  const latB = toRadians(b.lat);
  const halfLat = Math.sin((latB - latA) / 2);
  const halfLon = Math.sin(toRadians(b.lon - a.lon) / 2);
  const chord = halfLat ** 2 + Math.cos(latA) * Math.cos(latB) * halfLon ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(chord));
}

/** The line printed on the strip, from two city ids. Null when there is no honest distance to give. */
export function describeDistance(a: string | null, b: string | null): string | null {
  const from = a === null ? null : findCity(a);
  const to = b === null ? null : findCity(b);
  if (!from || !to || from.id === to.id) return null;
  const rounded = Math.round(distanceKm(from, to) / DISPLAY_STEP_KM) * DISPLAY_STEP_KM;
  return `about ${Math.max(rounded, DISPLAY_STEP_KM).toLocaleString("en-GB")} km apart`;
}

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Lower case without accents or apostrophes, with single spaces: "São Paulo" becomes "sao paulo". */
function foldText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replace(/[\s-]+/g, " ")
    .trim();
}
