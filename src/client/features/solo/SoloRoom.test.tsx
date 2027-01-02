import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SoloSnapshot } from "../../booth/contracts.ts";
import { CameraError, openCamera } from "../../camera/index.ts";
import { aCamera, aStripRenderer } from "../booth/testing/doubles.ts";
import { aPhoto } from "../booth/testing/live-fixtures.ts";
import { aSoloSession, fourPhotos } from "../booth/testing/solo-fixtures.ts";
import { SoloRoom } from "./SoloRoom.tsx";

vi.mock("../../camera/index.ts", async (original) => ({
  ...(await original<typeof import("../../camera/index.ts")>()),
  openCamera: vi.fn(),
}));
vi.mock("../../strip/index.ts", async (original) => ({
  ...(await original<typeof import("../../strip/index.ts")>()),
  createStripRenderer: () => aStripRenderer(),
  FrameSwatch: () => null,
}));

beforeEach(() => {
  vi.mocked(openCamera).mockImplementation(async () => aCamera());
  // This environment has no animations, so the printer waits for "Skip".
  Element.prototype.animate = () => ({ cancel: () => undefined }) as Animation;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function enter(change: Partial<SoloSnapshot> = {}) {
  const session = aSoloSession(change);
  await act(async () => {
    render(<SoloRoom session={session} />);
  });
  return session;
}

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("the one-phone booth", () => {
  it("says where the photos stay, and starts", async () => {
    const session = await enter();
    expect(screen.getByText("Your photos stay on this device unless you share them.")).toBeTruthy();
    press("Slide to shoot");
    expect(session.asked).toEqual(["start"]);
  });

  it("explains a camera that won't open and tries again", async () => {
    vi.mocked(openCamera).mockRejectedValueOnce(new CameraError("busy"));
    await enter();
    expect(screen.getByRole("heading", { name: "Another app has the camera" })).toBeTruthy();
    await act(async () => press("Try again"));
    expect(screen.getByRole("button", { name: "Slide to shoot" })).toBeTruthy();
  });

  it("lets one person decide about a retake", async () => {
    const challenger = { slot: 1, photo: aPhoto("new") };
    const session = await enter({ phase: "review", photos: fourPhotos(), challenger });
    press("Use the new one");
    expect(session.asked).toEqual(["judgeRetake"]);
  });

  it("prints, saves, then suggests a booth for two without insisting", async () => {
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    const session = await enter({ phase: "decorating", photos: fourPhotos() });
    press("Print the strip");
    expect(session.asked).toEqual(["finish"]);
    // What is kept is drawn again, sharper than what was chosen by.
    await act(async () => session.show({ phase: "finished" }));
    press("Skip");
    expect(screen.queryByText("Take one with someone far away")).toBeNull();

    await act(async () => press("Save strip"));
    expect(screen.getByText(/Sent to your downloads/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Take one with someone far away" })).toBeTruthy();
    press("Not now");
    expect(screen.queryByText("Take one with someone far away")).toBeNull();
  });

  it("asks whether everyone agrees before the share menu opens", async () => {
    const share = vi.fn(async () => undefined);
    Object.assign(navigator, { share, canShare: () => true });
    await enter({ phase: "finished", photos: fourPhotos() });
    press("Skip");
    press("Share");
    expect(share).not.toHaveBeenCalled();
    await act(async () => press("Everyone agrees"));
    expect(share).toHaveBeenCalledOnce();
  });
});
