# 3. Photos travel directly, with a relay behind them

**Status:** accepted, January 2027

## Decision

Each phone takes its own still at the shared shutter time. Halves go over a WebRTC data channel. If the
receiver has not confirmed within a few seconds, the sender uploads the half to the room, where it
waits until the receiver confirms it has stored a readable copy.

"Delivered" always means the receiver holds the photo. A successful upload never counts as delivery.

The live preview uses the same connection. Without one, it falls back to about one small still a second
through the room's socket, which is relayed and never stored.

## Consequences

- A session still finishes on networks that block direct connections, even with no TURN server.
- Relayed photos are encrypted in transit and at rest, but not end to end. Product copy must not claim
  otherwise.
