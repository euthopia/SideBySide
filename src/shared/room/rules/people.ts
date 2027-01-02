import { SEATS, type Seat } from "../../booth/vocabulary.ts";
import type { Participant, RoomState } from "../state.ts";

type People = RoomState["people"];

export const withPerson = (state: RoomState, seat: Seat, person: Participant): RoomState => ({
  ...state,
  people: { ...state.people, [seat]: person },
});

export const everyone = (people: People, test: (person: Participant) => boolean): boolean =>
  SEATS.every((seat) => {
    const person = people[seat];
    return person !== null && test(person);
  });

export const bothConnected = (state: RoomState): boolean =>
  everyone(state.people, (person) => person.connected);

const unready = (person: Participant | null): Participant | null =>
  person && { ...person, ready: false };

export const withoutReadiness = (people: People): People => ({
  host: unready(people.host),
  guest: unready(people.guest),
});

/** Everybody is shown the photo just taken, each for as long as they like. */
export const withEveryoneLooking = ({ host, guest }: People): People => ({
  host: host && { ...host, looking: true },
  guest: guest && { ...guest, looking: true },
});

export const withSeat = (seats: readonly Seat[], seat: Seat): readonly Seat[] =>
  seats.includes(seat) ? seats : [...seats, seat];
