import type { Day } from "@shared/days/calendar.ts";

/**
 * A daily entry for the phone's own calendar. It works on every phone, asks for no permission, and
 * we never learn whether or when someone is reminded. The time has no zone, so it follows them.
 */
export function dailyReminder(options: {
  readonly id: string;
  readonly firstDay: Day;
  /** "HH:MM" */
  readonly time: string;
  readonly title: string;
  readonly url: string;
}): File {
  const { id, firstDay, time, title, url } = options;
  const start = `${firstDay.replaceAll("-", "")}T${time.replace(":", "")}00`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Side by Side//Day by Day//EN",
    "BEGIN:VEVENT",
    `UID:${id}@side-by-side`,
    `DTSTAMP:${start}Z`,
    `DTSTART:${start}`,
    "DURATION:PT5M",
    "RRULE:FREQ=DAILY",
    "TRANSP:TRANSPARENT",
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(url)}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:PT0M",
    `DESCRIPTION:${escapeText(title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new File([lines.join("\r\n")], "day-by-day.ics", { type: "text/calendar" });
}

const escapeText = (text: string): string => text.replaceAll(/[\\;,]/g, "\\$&");
