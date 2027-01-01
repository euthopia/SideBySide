import { runDurableObjectAlarm } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { inviteCodeObject } from "../objects.ts";
import { bearer, call, createRoom, knock, lookup, rotateInvite } from "../testing/api.ts";
import { seatCouple } from "../testing/phone.ts";
import { CODE_WORDS } from "./code-words.ts";
import { newRoomId } from "./invite-key.ts";
import { newShortCode, parseShortCode } from "./short-code.ts";

const UNAVAILABLE = { status: "unavailable" };

describe("an invitation", () => {
  it("can be looked up by link or code without using it up", async () => {
    const { inviteKey, code, expiresAt } = await createRoom();
    expect(code).toMatch(/^[A-Z]{3,5} \d{4}$/);
    const open = { status: "open", inviteKey, hostName: "Mina", card: "classic", expiresAt };
    expect(await lookup(inviteKey)).toEqual(open);
    expect(await lookup(code)).toEqual(open);
    expect(await lookup(code)).toEqual(open);
  });

  it("accepts a code however it was typed", async () => {
    const { code } = await createRoom();
    const [word = "", digits = ""] = code.toLowerCase().split(" ");
    for (const typed of [word + digits, `${word}-${digits}`, ` ${word}  ${digits} `]) {
      expect(await lookup(typed)).toMatchObject({ status: "open" });
    }
  });

  it("does not say whether an invitation is unknown, mistyped or tampered with", async () => {
    const { inviteKey } = await createRoom();
    const tampered = inviteKey.slice(0, 22) + newRoomId();
    for (const invite of ["MINT 42", "not an invite", newRoomId() + newRoomId(), tampered]) {
      expect(await lookup(invite)).toEqual(UNAVAILABLE);
    }
    expect((await knock(tampered)).status).toBe(404);
  });

  it("is full once a guest has a seat", async () => {
    const { inviteKey, code } = await seatCouple();
    expect(await lookup(inviteKey)).toEqual({ status: "full" });
    expect(await lookup(code)).toEqual({ status: "full" });
    const response = await knock(inviteKey);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "full" });
  });

  it("lets one person wait at the door at a time", async () => {
    const { inviteKey } = await createRoom();
    expect((await knock(inviteKey)).status).toBe(200);
    const second = await knock(inviteKey);
    expect(second.status).toBe(409);
    expect(await second.json()).toEqual({ error: "busy" });
  });

  it("stops working, link and code, once the host replaces it", async () => {
    const room = await createRoom();
    const fresh = await rotateInvite(room);
    expect(await lookup(room.inviteKey)).toEqual(UNAVAILABLE);
    expect(await lookup(room.code)).toEqual(UNAVAILABLE);
    expect((await knock(room.inviteKey)).status).toBe(404);
    expect(await lookup(fresh.code)).toMatchObject({ status: "open", inviteKey: fresh.inviteKey });
  });

  it("can only be replaced by the host", async () => {
    const { roomId, guestKeys } = await seatCouple();
    const rotateWith = async (key: string) => {
      const init = { method: "POST", headers: bearer(key) };
      return (await call(`/api/rooms/${roomId}/invite`, init)).status;
    };
    expect(await rotateWith("wrong")).toBe(401);
    expect(await rotateWith(guestKeys.seatKey)).toBe(403);
  });
});

describe("short codes", () => {
  it("are made of distinct words that read back as they were written", () => {
    expect(new Set(CODE_WORDS).size).toBe(CODE_WORDS.length);
    expect(CODE_WORDS.length).toBeGreaterThanOrEqual(200);
    for (const word of CODE_WORDS) expect(parseShortCode(`${word} 0042`)).toBe(`${word}0042`);
    const code = newShortCode();
    expect(parseShortCode(code)).toBe(code);
  });

  it("stand for one invitation at a time, and are free again after it expires", async () => {
    const code = inviteCodeObject("MINT0001");
    const tomorrow = Date.now() + 86_400_000;
    expect(await code.reserve("first", tomorrow)).toBe(true);
    expect(await code.reserve("second", tomorrow)).toBe(false);
    expect(await code.resolve()).toBe("first");
    await runDurableObjectAlarm(code);
    expect(await code.resolve()).toBeNull();
    expect(await code.reserve("second", tomorrow)).toBe(true);
  });
});
