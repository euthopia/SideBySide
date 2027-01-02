import { HttpError } from "./errors.ts";

const OBJECT_ID = /^[\w-]{22}$/;

/** An id out of an address. Checked before anything is contacted, so made-up ones never wake it. */
export function objectId(written = ""): string {
  if (!OBJECT_ID.test(written)) throw new HttpError(404, "unavailable");
  return written;
}
