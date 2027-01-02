import * as v from "valibot";

/** A key made on a phone. 256 bits in characters that are safe in a link. */
export const phoneKeySchema = v.pipe(v.string(), v.regex(/^[\w-]{43}$/));
