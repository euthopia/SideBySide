import { CONTRIBUTOR_HEADER } from "@shared/party/protocol.ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  endParty,
  findParty,
  type GuestParty,
  give,
  givenTo,
  guestLink,
  type OrganisersParty,
  openContribution,
  organisedParties,
  organiserLink,
  startParty,
  takeBack,
} from "./index.ts";

const PARTY_ID = "p".repeat(22);
const refusal = (status: number) => Response.json({ error: "refused" }, { status });
const done = () => new Response(null, { status: 204 });

/** A server that only keeps what it is given, as the real one does. The real one has its own tests. */
function aServer() {
  const party = { body: null as Record<string, string> | null };
  const kept = new Map<string, { sealed: Blob; contributor: string }>();

  function view(key: string): Response {
    const { organiserKey, guestKey, details, keyring } = party.body ?? {};
    const times = { isOpen: true, closesAt: 2, erasedAt: 3 };
    if (key === guestKey) return Response.json({ role: "guest", details, ...times });
    if (key !== organiserKey) return refusal(401);
    const contributions = [...kept.keys()].map((id) => ({ id, at: 1, contributor: 1 }));
    const held = { contributions, contributors: 1 };
    return Response.json({ role: "organiser", details, keyring, ...held, ...times });
  }

  const answers: Record<string, (id: string, init: RequestInit) => Response> = {
    PUT: (id, { body, headers }) => {
      const contributor = new Headers(headers).get(CONTRIBUTOR_HEADER) ?? "";
      kept.set(id, { sealed: body as Blob, contributor });
      return done();
    },
    DELETE: (id) => {
      if (id) kept.delete(id);
      else party.body = null;
      return done();
    },
    GET: (id, { headers }) =>
      id
        ? new Response(kept.get(id)?.sealed)
        : view(new Headers(headers).get("authorization")?.slice("Bearer ".length) ?? ""),
  };

  async function answer(url: string, init: RequestInit = {}): Promise<Response> {
    if (init.method === "POST") {
      party.body = JSON.parse(String(init.body));
      return Response.json({ partyId: PARTY_ID }, { status: 201 });
    }
    const [, , , , , contribution = ""] = url.split("/");
    return party.body
      ? (answers[init.method ?? "GET"]?.(contribution, init) ?? refusal(404))
      : refusal(404);
  }
  return { party, kept, answers, answer: vi.fn(answer) };
}

let server: ReturnType<typeof aServer>;
beforeEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  server = aServer();
  vi.stubGlobal("fetch", server.answer);
});

const strip = () => new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" });
const plan = {
  title: "Mia turns thirty",
  organiser: "Mia",
  day: "2027-12-18",
  paper: "red-thread",
  endsAt: 1,
} as const;
const hashOf = (link: string) => new URL(link).hash;

async function asOrganiser(): Promise<OrganisersParty> {
  await startParty(plan);
  const party = await findParty(PARTY_ID, "");
  if (party?.role !== "organiser") throw new Error("The organiser should be let in");
  return party;
}

/** On another phone, from the link on the wall. */
async function asGuestOf(organisers: OrganisersParty): Promise<GuestParty> {
  const link = guestLink(organisers);
  localStorage.clear();
  const party = await findParty(PARTY_ID, hashOf(link));
  if (party?.role !== "guest") throw new Error("A guest should be let in as a guest");
  return party;
}

describe("a party, from both sides", () => {
  it("brings a guest’s strip and wish to the organiser", async () => {
    const found = await asOrganiser();
    const guest = await asGuestOf(found);
    expect(guest).toMatchObject({
      title: "Mia turns thirty",
      organiser: "Mia",
      day: "2027-12-18",
      paper: "red-thread",
      isOpen: true,
    });
    await give(guest, {
      strip: strip(),
      from: "Theo",
      wish: "Happy birthday",
      forEveryone: true,
    });

    const [id = ""] = server.kept.keys();
    const opened = await openContribution(found, id);
    expect(opened).toMatchObject({ from: "Theo", wish: "Happy birthday", forEveryone: true });
    expect(new Uint8Array(await opened.strip.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("lets the organiser carry on from their own link on another phone", async () => {
    const link = organiserLink(await asOrganiser());
    localStorage.clear();
    expect(await findParty(PARTY_ID, hashOf(link))).toMatchObject({ role: "organiser" });
    // And from then on without it.
    expect(await findParty(PARTY_ID, "")).toMatchObject({ role: "organiser" });
  });

  it("tells the server nothing it could read, and never puts a secret where it would be sent", async () => {
    const found = await asOrganiser();
    const sent = JSON.stringify(server.party.body);
    // Long enough that random characters never spell it by chance.
    expect(sent).not.toContain("turns thirty");
    for (const link of [guestLink(found), organiserLink(found)]) {
      const url = new URL(link);
      expect(url.pathname + url.search).toBe(`/party/${PARTY_ID}`);
    }
    for (const [url] of server.answer.mock.calls) expect(url).not.toContain("#");
  });

  it("remembers what this phone gave, and only it can take that back", async () => {
    const guest = await asGuestOf(await asOrganiser());
    await give(guest, { strip: strip(), from: "", wish: "", forEveryone: false });
    const [gift] = givenTo(guest.access.id);
    if (!gift) throw new Error("The gift should be remembered");
    expect(server.kept.get(gift)?.contributor).toMatch(/^[\w-]{43}$/);
    await takeBack(guest, gift);
    expect(givenTo(guest.access.id)).toEqual([]);
    expect(server.kept.size).toBe(0);
  });

  it("is one guest, however many strips it gives at once", async () => {
    const guest = await asGuestOf(await asOrganiser());
    const gift = { strip: strip(), from: "", wish: "", forEveryone: false };
    await Promise.all([give(guest, gift), give(guest, gift)]);
    expect(new Set([...server.kept.values()].map(({ contributor }) => contributor)).size).toBe(1);
    expect(givenTo(guest.access.id).toSorted()).toEqual([...server.kept.keys()].toSorted());
  });

  it("doesn’t count a strip that was turned away, and keeps one whose answer was lost", async () => {
    const guest = await asGuestOf(await asOrganiser());
    const gift = { strip: strip(), from: "", wish: "", forEveryone: false };
    server.answers.PUT = () => refusal(409);
    await expect(give(guest, gift)).rejects.toThrow();
    expect(givenTo(guest.access.id)).toEqual([]);

    server.answers.PUT = () => {
      throw new TypeError("The connection dropped");
    };
    await expect(give(guest, gift)).rejects.toThrow();
    expect(givenTo(guest.access.id)).toHaveLength(1);
  });

  it("can still take a strip back where the browser keeps nothing", async () => {
    const found = await asOrganiser();
    const blocked = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, clear: () => undefined });
    const guest = await asGuestOf(found);
    await give(guest, { strip: strip(), from: "", wish: "", forEveryone: false });
    const [gift = ""] = givenTo(guest.access.id);
    await takeBack(guest, gift);
    expect(server.kept.size).toBe(0);
  });

  it("is forgotten on this phone once it has ended", async () => {
    await endParty(await asOrganiser());
    expect(await findParty(PARTY_ID, "")).toBeNull();
  });

  it("is forgotten when it was ended somewhere else", async () => {
    await asOrganiser();
    server.party.body = null;
    expect(await findParty(PARTY_ID, "")).toBeNull();
    expect(organisedParties.find(PARTY_ID)).toBeNull();
  });

  it("has nothing left to take back once it is over", async () => {
    const guest = await asGuestOf(await asOrganiser());
    await give(guest, { strip: strip(), from: "", wish: "", forEveryone: false });
    server.party.body = null;
    const [id = ""] = givenTo(PARTY_ID);
    await takeBack(guest, id);
    expect(givenTo(PARTY_ID)).toEqual([]);
  });
});
