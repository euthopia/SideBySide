import { type Seat, SHARE_MEDIA, type ShareMedium } from "../../booth/vocabulary.ts";
import { accept, reject, type TransitionResult } from "../events.ts";
import type { RoomState, ShareAgreement } from "../state.ts";

const withAgreement = (
  state: RoomState,
  medium: ShareMedium,
  agreement: ShareAgreement,
): RoomState => ({ ...state, sharing: { ...state.sharing, [medium]: agreement } });

/**
 * Two people asking is two people agreeing. After a "no", only the person who said it may raise the
 * question again, so nobody can be asked over and over.
 */
export function requestSharing(
  state: RoomState,
  seat: Seat,
  medium: ShareMedium,
): TransitionResult {
  const agreement = state.sharing[medium];
  const asked = withAgreement(state, medium, { status: "requested", by: seat });
  switch (agreement.status) {
    case "private":
      return accept(asked);
    case "requested":
      return accept(
        agreement.by === seat ? state : withAgreement(state, medium, { status: "approved" }),
      );
    case "approved":
      return accept(state);
    case "declined":
      return agreement.by === seat ? accept(asked) : reject("not-allowed");
  }
}

export function answerSharing(
  state: RoomState,
  seat: Seat,
  answer: { medium: ShareMedium; approve: boolean },
): TransitionResult {
  const agreement = state.sharing[answer.medium];
  if (agreement.status !== "requested") return reject("stale");
  if (agreement.by === seat) return reject("not-allowed");
  const answered: ShareAgreement = answer.approve
    ? { status: "approved" }
    : { status: "declined", by: seat };
  return accept(withAgreement(state, answer.medium, answered));
}

/**
 * Counts as this person's "no" to everything. An earlier "no" stays with whoever said it; otherwise
 * someone who was turned down could claim it here and ask again.
 */
export function keepPrivate(state: RoomState, seat: Seat): TransitionResult {
  return accept(SHARE_MEDIA.reduce((latest, medium) => decline(latest, seat, medium), state));
}

const decline = (state: RoomState, seat: Seat, medium: ShareMedium): RoomState =>
  state.sharing[medium].status === "declined"
    ? state
    : withAgreement(state, medium, { status: "declined", by: seat });
