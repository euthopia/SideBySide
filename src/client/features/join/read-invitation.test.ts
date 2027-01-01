import { describe, expect, it } from "vitest";
import { readInvitation } from "./read-invitation.ts";

describe("readInvitation", () => {
  it.each(["MINT 4207", "mint4207", " Mint  4207 ", "mint-4207"])(
    "reads the code in %j",
    (typed) => {
      expect(readInvitation(typed)).toBe("MINT 4207");
    },
  );

  it("takes the key out of a pasted link", () => {
    expect(readInvitation("https://booth.example/join/aB3_x-9?openExternalBrowser=1")).toBe(
      "aB3_x-9",
    );
  });

  it.each(["", "MINT", "4207", "MINT 42", "hello there"])("rejects %j", (typed) => {
    expect(readInvitation(typed)).toBeNull();
  });
});
