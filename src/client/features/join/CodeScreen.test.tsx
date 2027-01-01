import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { lookupInvite } from "../../api/index.ts";
import CodeScreen from "./CodeScreen.tsx";

vi.mock("../../api/index.ts", async (original) => ({
  ...(await original<typeof import("../../api/index.ts")>()),
  lookupInvite: vi.fn(),
}));

function enter(code: string) {
  const location = memoryLocation({ path: "/code", record: true });
  render(
    <Router hook={location.hook}>
      <CodeScreen />
    </Router>,
  );
  fireEvent.change(screen.getByLabelText("Code from your host"), { target: { value: code } });
  fireEvent.click(screen.getByRole("button", { name: "Find the booth" }));
  return location;
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("opens the invitation behind a code", async () => {
  vi.mocked(lookupInvite).mockResolvedValue({
    status: "open",
    inviteKey: "invite-key",
    hostName: "Mia",
    card: "classic",
    expiresAt: Date.now() + 60_000,
  });
  const location = enter("mint4207");

  await waitFor(() => expect(location.history).toContain("/join/invite-key"));
  expect(lookupInvite).toHaveBeenCalledExactlyOnceWith("MINT 4207");
});

it("explains what a code looks like without asking the server", () => {
  enter("hello");
  expect(screen.getByText(/A code is a word and four numbers/)).toBeTruthy();
  expect(lookupInvite).not.toHaveBeenCalled();
});

it.each([
  ["unavailable", /No open booth has this code/],
  ["full", /already has two people/],
] as const)("stays here when the booth is %s", async (status, message) => {
  vi.mocked(lookupInvite).mockResolvedValue({ status });
  const location = enter("MINT 4207");
  expect(await screen.findByText(message)).toBeTruthy();
  expect(location.history).toEqual(["/code"]);
});
