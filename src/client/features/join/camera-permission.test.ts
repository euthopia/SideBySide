import { describe, expect, it } from "vitest";
import { cameraPermissionSteps } from "./camera-permission.ts";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15";

describe("cameraPermissionSteps", () => {
  it.each([
    ["Safari on iPhone", `${IPHONE} Version/19.1 Mobile/15E148 Safari/604.1`, "website settings"],
    ["Chrome on iPhone", `${IPHONE} CriOS/142.0 Mobile/15E148 Safari/604.1`, "scroll to Chrome"],
    ["Firefox on iPhone", `${IPHONE} FxiOS/140.0 Mobile/15E148`, "scroll to Firefox"],
    [
      "Safari on Mac",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/19.1 Safari/605.1.15",
      "Settings for This Website",
    ],
    ["Firefox on Android", "Mozilla/5.0 (Android 16; Mobile; rv:140.0) Firefox/140.0", "clear the"],
    [
      "Chrome on Android",
      "Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/142.0 Mobile Safari/537.36",
      "open Permissions",
    ],
  ])("gives the steps for %s", (_browser, userAgent, step) => {
    expect(cameraPermissionSteps(userAgent)).toContain(step);
  });
});
