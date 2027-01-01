/** "Saturday 9 January at 16:32", in the reader's own time. */
export const formatDeadline = (expiresAt: number): string =>
  new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(expiresAt);

export const HEART_POSE = "half-a-heart";
export const INVITATION = "I’ve taken my half. Complete yours?";
