import { describe, expect, it } from "vitest";
import { zipParty } from "./zip-party.ts";

const strip = new Blob(["picture"]);

describe("saving a whole party", () => {
  it("names each strip after its guest, and keeps what they wrote", async () => {
    const zip = await zipParty("Mia & co: 30!", [
      { strip, from: "Théo / 李", wish: "Happy birthday", forEveryone: false },
      { strip, from: "", wish: "", forEveryone: false },
    ]);
    expect(zip.name).toBe("Mia co 30.zip");
    const inside = new TextDecoder().decode(await zip.arrayBuffer());
    expect(inside).toContain("001 Théo 李.jpg");
    expect(inside).toContain("002.jpg");
    expect(inside).toContain("001  Théo / 李\nHappy birthday");
  });
});
