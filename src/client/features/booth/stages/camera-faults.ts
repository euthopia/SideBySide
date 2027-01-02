import type { CameraFault } from "../../../booth/contracts.ts";
import { cameraPermissionSteps } from "../../join/camera-permission.ts";

interface Explanation {
  readonly title: string;
  readonly remedy: string;
}

const EXPLANATIONS: Readonly<Record<Exclude<CameraFault, "denied">, Explanation>> = {
  missing: {
    title: "There’s no camera here",
    remedy: "Plug one in, or carry on with your phone. You won’t lose anything you’ve filled in.",
  },
  busy: {
    title: "Another app has the camera",
    remedy: "Close video calls and other camera apps, then try again.",
  },
  insecure: {
    title: "The camera needs a secure page",
    remedy: "Open this page again and make sure the address starts with https.",
  },
  unsupported: {
    title: "This browser can’t open the camera",
    remedy: "Use an up-to-date Safari, Chrome, Firefox or Edge.",
  },
};

/** What went wrong with the camera, and what to do about it in this browser. */
export const explainFault = (fault: CameraFault): Explanation =>
  fault === "denied"
    ? {
        title: "The camera is switched off for this page",
        remedy: cameraPermissionSteps(navigator.userAgent),
      }
    : EXPLANATIONS[fault];
