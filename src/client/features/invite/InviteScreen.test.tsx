import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { ApiError, createRoom, savedSeat } from "../../api/index.ts";
import InviteScreen from "./InviteScreen.tsx";

vi.mock("../../api/index.ts", async (original) => ({
  ...(await original<typeof import("../../api/index.ts")>()),
  createRoom: vi.fn(),
}));

const expiresAt = Date.now() + 60_000;
const invite = { inviteKey: "invite-key", code: "MINT 4207", expiresAt };

function openScreen() {
  const location = memoryLocation({ path: "/invite", record: true });
  render(
    <Router hook={location.hook}>
      <InviteScreen />
    </Router>,
  );
  return location;
}

const writeName = (name: string) =>
  fireEvent.change(screen.getByLabelText("Your first name"), { target: { value: name } });
const create = () => fireEvent.click(screen.getByRole("button", { name: "Create invitation" }));

beforeEach(() => {
  vi.mocked(createRoom).mockResolvedValue({ roomId: "room", seatKey: "secret", ...invite });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  savedSeat.clear();
});

it("creates a room with the Classic card, keeps the host seat and opens the booth", async () => {
  const location = openScreen();
  writeName("  Mia ");
  create();

  await waitFor(() => expect(location.history).toEqual(["/invite", "/booth"]));
  expect(createRoom).toHaveBeenCalledExactlyOnceWith({ hostName: "Mia", card: "classic" });
  expect(savedSeat.load()).toEqual({
    roomId: "room",
    seatKey: "secret",
    role: "host",
    expiresAt,
    invite,
  });
});

it("sends the card that was picked", async () => {
  const location = openScreen();
  fireEvent.click(screen.getByRole("radio", { name: /^Playful/ }));
  writeName("Mia");
  create();

  await waitFor(() => expect(location.history).toContain("/booth"));
  expect(createRoom).toHaveBeenCalledWith({ hostName: "Mia", card: "playful" });
});

it("asks for a name before creating anything", () => {
  openScreen();
  create();

  expect(screen.getByText("Write your first name to continue.")).toBeTruthy();
  expect(createRoom).not.toHaveBeenCalled();
});

it("stays on the ticket and explains when the connection fails", async () => {
  vi.mocked(createRoom).mockRejectedValue(new ApiError(0, "network"));
  const location = openScreen();
  writeName("Mia");
  create();

  expect((await screen.findByRole("alert")).textContent).toContain("Check your connection");
  expect(location.history).toEqual(["/invite"]);
  expect(savedSeat.load()).toBeNull();
});
