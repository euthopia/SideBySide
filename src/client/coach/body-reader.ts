import type { Pose, PoseConfig } from "@mediapipe/pose";
import libraryUrl from "@mediapipe/pose/pose.js?url&no-inline";
import modelUrl from "@mediapipe/pose/pose_landmark_lite.tflite?url&no-inline";
import assetsUrl from "@mediapipe/pose/pose_solution_packed_assets.data?url&no-inline";
import assetsLoaderUrl from "@mediapipe/pose/pose_solution_packed_assets_loader.js?url&no-inline";
import simdLoaderUrl from "@mediapipe/pose/pose_solution_simd_wasm_bin.js?url&no-inline";
import simdWasmUrl from "@mediapipe/pose/pose_solution_simd_wasm_bin.wasm?url&no-inline";
import plainLoaderUrl from "@mediapipe/pose/pose_solution_wasm_bin.js?url&no-inline";
import plainWasmUrl from "@mediapipe/pose/pose_solution_wasm_bin.wasm?url&no-inline";
import graphUrl from "@mediapipe/pose/pose_web.binarypb?url&no-inline";
import { type Body, bodyFrom } from "./body.ts";

/** Everything the library fetches comes from our own site, under the names the build gave it. */
const FILES: Readonly<Record<string, string>> = {
  "pose_landmark_lite.tflite": modelUrl,
  "pose_solution_packed_assets.data": assetsUrl,
  "pose_solution_packed_assets_loader.js": assetsLoaderUrl,
  "pose_solution_simd_wasm_bin.js": simdLoaderUrl,
  "pose_solution_simd_wasm_bin.wasm": simdWasmUrl,
  "pose_solution_wasm_bin.js": plainLoaderUrl,
  "pose_solution_wasm_bin.wasm": plainWasmUrl,
  "pose_web.binarypb": graphUrl,
};

declare global {
  interface Window {
    Pose?: new (config: PoseConfig) => Pose;
  }
}

/** Finds the person in a picture. Everything happens in this browser. */
export class BodyReader {
  readonly #pose: Pose;
  #latest: Body | null = null;
  #aspect = 1;

  private constructor(pose: Pose) {
    this.#pose = pose;
    pose.setOptions({ modelComplexity: 0, smoothLandmarks: true });
    pose.onResults(({ poseLandmarks }) => {
      this.#latest = poseLandmarks ? bodyFrom(poseLandmarks, this.#aspect) : null;
    });
  }

  /** Several megabytes the first time. The browser keeps them after that. */
  static async load(): Promise<BodyReader> {
    if (!window.Pose) await addScript(libraryUrl);
    if (!window.Pose) throw new Error("The pose library did not start");
    const pose = new window.Pose({ locateFile: (name) => FILES[name] ?? name });
    const reader = new BodyReader(pose);
    await pose.initialize();
    return reader;
  }

  async read(picture: HTMLCanvasElement): Promise<Body | null> {
    this.#aspect = picture.width / picture.height;
    await this.#pose.send({ image: picture });
    return this.#latest;
  }
}

/** The library is a classic script that puts itself on `window`, not a module. */
function addScript(src: string): Promise<void> {
  const script = document.createElement("script");
  script.src = src;
  return new Promise((resolve, reject) => {
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("The pose library did not arrive"));
    document.head.append(script);
  });
}
