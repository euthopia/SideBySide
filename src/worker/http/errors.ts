/** An answer that ends the request early. Thrown by handlers, turned into JSON in one place. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}

export const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** It is done, and there is nothing to say about it. */
export const done = (): Response => new Response(null, { status: 204 });

export const errorResponse = ({ status, message }: HttpError): Response =>
  json({ error: message }, status);
