/** "Saturday 9 January at 16:32", in the reader's own time. */
export const formatDeadline = (at: number): string =>
  new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(at);

/** "Saturday 9 January", in the reader's own time. */
export const formatDay = (at: number): string =>
  new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(at);
