# 1. One Worker, one Durable Object per room

**Status:** accepted, January 2027

## Decision

The whole product ships as a single Cloudflare Worker that serves the web app and `/api/*`. Each live
session is one Durable Object holding the room's state, its two sockets and any photo in transit.

## Why

- Two phones must agree on one countdown, one set of takes and one approved composition. A Durable
  Object is single-threaded, so the order of events is never in doubt.
- Room, sockets and temporary photos share one lifetime. Ending a room is one `deleteAll()`, which
  makes the promise "deleted after delivery or 24 hours" easy to keep and to test.
- One deployable is enough for one maintainer.

## Consequences

- Temporary photos are stored as SQLite blobs rather than in R2. Halves are capped at 1.5 MB, below the
  2 MB row limit. Albums and events, in later releases, will need object storage.
- Rooms cannot be listed or searched. This is deliberate.
