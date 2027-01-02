import { zoneOf } from "@shared/booth/city-zones.ts";
import { type Day, daysBetween, isDay } from "@shared/days/calendar.ts";
import * as v from "valibot";
import { openText, sealText } from "../sealed/index.ts";

/** The next time the two of them are in one place. They choose the city; nothing is looked up. */
const visitSchema = v.object({
  day: v.pipe(v.string(), v.check(isDay)),
  city: v.nullable(v.string()),
});
export type Visit = v.InferOutput<typeof visitSchema>;

export const sealVisit = (visit: Visit, secret: string): Promise<string> =>
  sealText(JSON.stringify(visit), secret);

/** A visit this app can't read, perhaps from a newer one, is no visit. The rest still opens. */
export async function openVisit(sealed: string | null, secret: string): Promise<Visit | null> {
  if (!sealed) return null;
  try {
    const text = await openText(sealed, secret);
    const visit = v.safeParse(v.pipe(v.string(), v.parseJson(), visitSchema), text);
    return visit.success ? visit.output : null;
  } catch {
    return null;
  }
}

/**
 * Nights to go, by the calendar of the city they meet in, so both phones show one number wherever
 * they are. Negative once it has passed.
 */
export function daysUntil({ day, city }: Visit, now: Date): number {
  const zone = city ? zoneOf(city) : null;
  return daysBetween(dayIn(zone, now), day);
}

function dayIn(timeZone: string | null, now: Date): Day {
  // Sweden writes its dates the way our days are written.
  return new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(timeZone && { timeZone }),
  }).format(now);
}
