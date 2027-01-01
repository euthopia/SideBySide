import { HttpError } from "./errors.ts";

/** What a Durable Object says back. Thrown errors lose their type on the way, so refusals are values. */
export type Refusal = "unavailable" | "unauthorized" | "forbidden" | "full" | "busy";
export type Answer<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly refusal: Refusal };

const REFUSAL_STATUS: Readonly<Record<Refusal, number>> = {
  unavailable: 404,
  unauthorized: 401,
  forbidden: 403,
  full: 409,
  busy: 409,
};

export const answer = <T>(value: T): Answer<T> => ({ ok: true, value });
export const refuse = (refusal: Refusal): Answer<never> => ({ ok: false, refusal });

/** The value, or the matching HTTP error. */
export function unwrap<T>(answer: Answer<T>): T {
  if (answer.ok) return answer.value;
  throw new HttpError(REFUSAL_STATUS[answer.refusal], answer.refusal);
}
