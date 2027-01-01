export type { Advice } from "./advice.ts";
export { type Mark, markFor, type Place } from "./mark.ts";
export { type Coaching, PoseCoach } from "./pose-coach.ts";

let loading: Promise<import("./body-reader.ts").BodyReader> | null = null;

/** One reader serves every session on this page, because starting it is the expensive part. */
export function loadBodyReader() {
  loading ??= import("./body-reader.ts")
    .then(({ BodyReader }) => BodyReader.load())
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}
