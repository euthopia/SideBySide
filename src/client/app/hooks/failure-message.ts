import { ApiError } from "../../api/index.ts";

/** Plain words for a request that failed for no reason the person could have caused. */
export function failureMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "network") {
      return "We couldn’t reach the booth. Check your connection and try again.";
    }
    if (error.status === 429) return "That was a lot of tries. Wait a minute, then try again.";
  }
  return "Something went wrong on our side. Try again in a moment.";
}
