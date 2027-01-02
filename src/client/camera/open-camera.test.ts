import { HALF_ASPECT } from "@shared/booth/vocabulary.ts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cameraSupport, openCamera } from "./index.ts";

const JPEG = new Blob(["jpeg"], { type: "image/jpeg" });

function fakeStream(facingMode?: string) {
  const track = {
    readyState: "live",
    getSettings: () => ({ facingMode }),
    stop: vi.fn(() => {
      track.readyState = "ended";
    }),
  };
  return { track, getTracks: () => [track], getVideoTracks: () => [track] };
}

const getUserMedia = vi.fn();
const context = { translate: vi.fn(), scale: vi.fn(), drawImage: vi.fn() };
let frame = { width: 1920, height: 1440 };

beforeEach(() => {
  frame = { width: 1920, height: 1440 };
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
  const video = HTMLVideoElement.prototype;
  vi.spyOn(video, "play").mockResolvedValue();
  vi.spyOn(video, "paused", "get").mockReturnValue(false);
  vi.spyOn(video, "srcObject", "set").mockImplementation(() => undefined);
  Object.defineProperties(video, {
    videoWidth: { configurable: true, get: () => frame.width },
    videoHeight: { configurable: true, get: () => frame.height },
  });
  const canvas = HTMLCanvasElement.prototype;
  vi.spyOn(canvas, "getContext").mockReturnValue(context as never);
  vi.spyOn(canvas, "toBlob").mockImplementation((done) => done(JPEG));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("cameraSupport", () => {
  it("separates an insecure page from a browser without cameras", () => {
    expect(cameraSupport()).toBe("ready");
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
    expect(cameraSupport()).toBe("unsupported");
    vi.stubGlobal("isSecureContext", false);
    expect(cameraSupport()).toBe("insecure");
  });
});

describe("openCamera", () => {
  it.each([
    ["NotAllowedError", "denied"],
    ["NotFoundError", "missing"],
    ["NotReadableError", "busy"],
  ])("explains %s as %s", async (name, fault) => {
    getUserMedia.mockRejectedValue(new DOMException("", name));
    await expect(openCamera({ facing: "front" })).rejects.toMatchObject({
      name: "CameraError",
      fault,
    });
  });

  it("uses a slow camera as it is, rather than none", async () => {
    getUserMedia
      .mockRejectedValueOnce(Object.assign(new Error("slow"), { name: "OverconstrainedError" }))
      .mockResolvedValueOnce(fakeStream("user"));
    await expect(openCamera({ facing: "front" })).resolves.toMatchObject({ facing: "front" });
    expect(getUserMedia).toHaveBeenCalledTimes(2);
  });

  it("releases the hardware if the picture cannot start", async () => {
    const stream = fakeStream();
    getUserMedia.mockResolvedValue(stream);
    vi.spyOn(HTMLVideoElement.prototype, "play").mockRejectedValue(
      new DOMException("", "AbortError"),
    );
    await expect(openCamera({ facing: "front" })).rejects.toMatchObject({ fault: "busy" });
    expect(stream.track.stop).toHaveBeenCalled();
  });

  it("mirrors a front camera in the saved still and leaves a rear one alone", async () => {
    getUserMedia.mockResolvedValue(fakeStream("user"));
    const front = await openCamera({ facing: "front" });
    expect(front.mirrored).toBe(true);
    await expect(front.capture({ aspect: HALF_ASPECT, height: 1080 })).resolves.toBe(JPEG);
    expect(context.scale).toHaveBeenCalledWith(-1, 1);

    context.scale.mockClear();
    getUserMedia.mockResolvedValue(fakeStream("environment"));
    const rear = await openCamera({ facing: "rear" });
    await rear.capture({ aspect: HALF_ASPECT, height: 1080 });
    expect(rear.mirrored).toBe(false);
    expect(context.scale).not.toHaveBeenCalled();
  });

  it("crops to the current orientation after the phone is turned", async () => {
    getUserMedia.mockResolvedValue(fakeStream());
    const camera = await openCamera({ facing: "front" });
    frame = { width: 1440, height: 1920 };
    await camera.capture({ aspect: HALF_ASPECT, height: 1080 });
    const [, x, y, width, height] = context.drawImage.mock.calls[0] ?? [];
    expect([x, y, width, height]).toEqual([80, 0, 1280, 1920]);
  });

  it("stops the hardware and refuses to capture afterwards", async () => {
    const stream = fakeStream();
    getUserMedia.mockResolvedValue(stream);
    const camera = await openCamera({ facing: "front" });
    camera.stop();
    expect(stream.track.stop).toHaveBeenCalled();
    await expect(camera.capture({ aspect: 1, height: 100 })).rejects.toThrow();
  });
});
