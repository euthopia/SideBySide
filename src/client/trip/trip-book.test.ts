import { describe, expect, it } from "vitest";
import { openTripBook, placesOn, type Stop } from "./trip-book.ts";

const photo = (text: string) => new Blob([text], { type: "image/jpeg" });
const stop = (id: number, place: string): Stop => ({ id, place, photo: photo(place) });

describe("a trip", () => {
  it("still works, and says so, in a browser that won’t keep photos", async () => {
    const book = openTripBook();
    await book.add(photo("one"));
    await book.add(photo("two"));
    expect(book.get()).toMatchObject({ isKept: false, stops: [{ id: 1 }, { id: 2 }] });
  });

  it("names, removes and forgets, and holds four at most", async () => {
    const book = openTripBook();
    for (const text of ["a", "b", "c", "d", "e"]) await book.add(photo(text));
    expect(book.get()?.stops).toHaveLength(4);
    await book.name(2, "Penang");
    await book.remove(1);
    expect(book.get()?.stops.map(({ id, place }) => [id, place])).toEqual([
      [2, "Penang"],
      [3, ""],
      [4, ""],
    ]);
    await book.clear();
    expect(book.get()?.stops).toEqual([]);
  });
});

describe("the places on a strip", () => {
  it("are all named while they fit, and then the first and the last", () => {
    expect(placesOn([stop(1, "Penang"), stop(2, " ")])).toEqual(["Penang"]);
    expect(placesOn([stop(1, "Penang"), stop(2, "Ipoh")])).toEqual(["Penang", "Ipoh"]);
    expect(placesOn([stop(1, "Penang"), stop(2, "Ipoh"), stop(3, "Kyoto")])).toEqual([
      "Penang to Kyoto",
    ]);
  });
});
