# 2. The room's rules are a pure state machine

**Status:** accepted, January 2027

## Decision

`src/shared/room/transition.ts` holds every rule of a live session as a pure function from a state and
an event to a new state or a rejection. The Durable Object persists and broadcasts; it decides nothing.
Clients render the last confirmed state and never advance on their own.

Commands name what they act on: a shot id, a take id or a composition revision. A late command is
therefore recognisably stale, and is rejected without comparing a global revision, which would also
reject harmless simultaneous actions.

## Consequences

- Every interruption rule can be tested in milliseconds without a network.
- A new feature starts as a command, a rule and a test before it has a screen.
