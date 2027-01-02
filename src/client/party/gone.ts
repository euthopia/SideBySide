import { ApiError } from "../api/http.ts";

/** The party has ended, or what was asked for was taken back. */
export const isGone = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404;
