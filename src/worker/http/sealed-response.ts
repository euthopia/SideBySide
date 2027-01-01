/** Bytes only the two people can read. Never cached, sniffed or shown by a browser. */
export const sealedResponse = (sealed: ArrayBuffer): Response =>
  new Response(sealed, {
    headers: {
      "content-type": "application/octet-stream",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
