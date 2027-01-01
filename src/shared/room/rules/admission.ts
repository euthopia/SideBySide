import type { Seat } from "../../booth/vocabulary.ts";
import { accept, reject, type TransitionResult } from "../events.ts";
import type { Knock, RoomState } from "../state.ts";
import { withPerson } from "./people.ts";
import { discardShot } from "./shooting.ts";

export function knock(state: RoomState, newKnock: Knock): TransitionResult {
  if (state.people.guest) return reject("wrong-phase");
  if (state.knock) return reject("not-ready");
  return accept({ ...state, knock: newKnock });
}

export function withdrawKnock(state: RoomState, knockId: string): TransitionResult {
  if (state.knock?.id !== knockId) return reject("stale");
  return accept({ ...state, knock: null });
}

/** The guest starts out disconnected; the room reports their socket separately. */
export function admit(state: RoomState, knockId: string): TransitionResult {
  if (state.knock?.id !== knockId) return reject("stale");
  const guest = { name: state.knock.name, connected: false, ready: false };
  return accept(withPerson({ ...state, phase: "framing", knock: null }, "guest", guest));
}

export function connect(state: RoomState, seat: Seat): TransitionResult {
  const person = state.people[seat];
  if (!person) return reject("wrong-phase");
  return accept(person.connected ? state : withPerson(state, seat, { ...person, connected: true }));
}

/** Someone who drops is no longer posing, so they must say they are ready again. */
export function disconnect(state: RoomState, seat: Seat): TransitionResult {
  const person = state.people[seat];
  if (!person) return reject("wrong-phase");
  if (!person.connected) return accept(state);
  const dropped = withPerson(state, seat, { ...person, connected: false, ready: false });
  return accept(dropped.shot ? discardShot(dropped, dropped.shot, "partner-dropped") : dropped);
}
