import type { InviteLookup } from "@shared/room/protocol.ts";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { ApiError, knock, lookupInvite, savedSeat } from "../../api/index.ts";
import type { CameraFault } from "../../booth/contracts.ts";
import { CameraError, openCamera } from "../../camera/index.ts";
import JoinScreen from "./JoinScreen.tsx";

vi.mock("../../api/index.ts", async (original) => ({
  ...(await original<typeof import("../../api/index.ts")>()),
  lookupInvite: vi.fn(),
  knock: vi.fn(),
}));
vi.mock("../../camera/index.ts", async (original) => ({
  ...(await original<typeof import("../../camera/index.ts")>()),
  openCamera: vi.fn(),
}));

const expiresAt = Date.now() + 60_000;
const openInvitation: InviteLookup = {
  status: "open",
  inviteKey: "invite-key",
  hostName: "Mia",
  card: "classic",
  expiresAt,
};

function openLink() {
  const location = memoryLocation({ path: "/join/invite-key", record: true });
  render(
    <Router hook={location.hook}>
      <JoinScreen inviteKey="invite-key" />
    </Router>,
  );
  return location;
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const heading = (name: string) => screen.findByRole("heading", { level: 1, name });

async function checkCamera() {
  const location = openLink();
  await heading("Mia invited you");
  fireEvent.change(screen.getByLabelText("Your first name"), { target: { value: "Jay" } });
  press("Check my camera");
  return location;
}

const askToJoin = async () => {
  const button = await screen.findByRole<HTMLButtonElement>("button", { name: "Ask to join" });
  await waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
};

const stopCamera = vi.fn();

beforeEach(() => {
  vi.mocked(lookupInvite).mockResolvedValue(openInvitation);
  vi.mocked(knock).mockResolvedValue({ roomId: "room", seatKey: "secret" });
  vi.mocked(openCamera).mockImplementation(async () => ({
    stream: new MediaStream(),
    facing: "front",
    mirrored: true,
    capture: async () => new Blob(),
    stop: stopCamera,
  }));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  savedSeat.clear();
});

describe("an open invitation", () => {
  it("leads from the name, through a private preview, to asking to join", async () => {
    const location = await checkCamera();
    await heading("Only you can see this");
    expect(knock).not.toHaveBeenCalled();
    await askToJoin();

    await waitFor(() => expect(location.history).toContain("/booth"));
    expect(knock).toHaveBeenCalledExactlyOnceWith({ inviteKey: "invite-key", name: "Jay" });
    expect(savedSeat.load()).toEqual({
      roomId: "room",
      seatKey: "secret",
      role: "guest",
      expiresAt,
      hostName: "Mia",
    });
  });

  it("asks for a name before touching the camera", async () => {
    openLink();
    await heading("Mia invited you");
    press("Check my camera");

    expect(screen.getByText("Write your first name to continue.")).toBeTruthy();
    expect(openCamera).not.toHaveBeenCalled();
  });

  it("can be declined, and reopened", async () => {
    openLink();
    await heading("Mia invited you");
    press("Decline");
    await heading("Maybe another time");
    press("Back to the invitation");

    await heading("Mia invited you");
    expect(knock).not.toHaveBeenCalled();
  });

  it("switches the camera off when going back", async () => {
    await checkCamera();
    await waitFor(() => expect(openCamera).toHaveBeenCalled());
    await screen.findByLabelText("Your camera");
    press("Back");

    await heading("Mia invited you");
    expect(stopCamera).toHaveBeenCalled();
  });
});

describe("a closed invitation", () => {
  it.each([
    ["full", "This booth is full"],
    ["unavailable", "This invitation isn’t open"],
  ] as const)("explains when it is %s", async (status, title) => {
    vi.mocked(lookupInvite).mockResolvedValue({ status });
    openLink();
    expect(await heading(title)).toBeTruthy();
  });

  it("explains when someone else is waiting, and looks again on request", async () => {
    vi.mocked(knock).mockRejectedValue(new ApiError(409, "busy"));
    await checkCamera();
    await askToJoin();
    await heading("Someone else is waiting");
    expect(savedSeat.load()).toBeNull();

    press("Try again");
    expect(await heading("Only you can see this")).toBeTruthy();
    expect(lookupInvite).toHaveBeenCalledTimes(2);
  });

  it("offers a retry after a network failure", async () => {
    vi.mocked(lookupInvite).mockRejectedValueOnce(new ApiError(0, "network"));
    openLink();
    await heading("The invitation didn’t load");
    press("Try again");
    expect(await heading("Mia invited you")).toBeTruthy();
  });

  it("recognises the host’s own link", async () => {
    savedSeat.save({
      roomId: "room",
      seatKey: "host-secret",
      role: "host",
      expiresAt,
      invite: { inviteKey: "invite-key", code: "MINT 4207", expiresAt },
    });
    openLink();
    expect(await heading("This is your own invitation")).toBeTruthy();
  });
});

describe("a camera that does not open", () => {
  it.each<[CameraFault, string]>([
    ["denied", "The camera is switched off for this page"],
    ["missing", "There’s no camera here"],
    ["busy", "Another app has the camera"],
    ["insecure", "The camera needs a secure page"],
    ["unsupported", "This browser can’t open the camera"],
  ])("explains %s and lets the person retry or move on", async (fault, title) => {
    vi.mocked(openCamera).mockRejectedValueOnce(new CameraError(fault));
    await checkCamera();
    await heading(title);
    expect(screen.getByRole("button", { name: "Continue on my phone" })).toBeTruthy();

    press("Try again");
    expect(await heading("Only you can see this")).toBeTruthy();
  });
});
