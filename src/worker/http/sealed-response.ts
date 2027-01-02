/**
 * Bytes only the two people can read. Never sniffed or shown by a browser, and only kept by it when
 * they can never change, so that a month of them is fetched once.
 */
export const sealedResponse = (sealed: ArrayBuffer, isFinal = false): Response =>
  new Response(sealed, {
    headers: {
      "content-type": "application/octet-stream",
      "cache-control": isFinal ? "private, max-age=2592000, immutable" : "no-store",
      "x-content-type-options": "nosniff",
    },
  });
