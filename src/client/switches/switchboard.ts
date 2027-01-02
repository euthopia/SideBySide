import type { SwitchBoard, SwitchName } from "@shared/switches.ts";
import { deviceStorage } from "../api/device-storage.ts";
import { readJson, request } from "../api/http.ts";

const STORAGE_KEY = "side-by-side.switched-off";

/** Starts from what this device saw last, so an extra that is off does not flash by on every visit. */
let off: ReadonlySet<string> = new Set(deviceStorage.read(STORAGE_KEY)?.split(","));
let isAsked = false;
const listeners = new Set<() => void>();

export const isOn = (name: SwitchName): boolean => !off.has(name);

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  ask();
  return () => void listeners.delete(listener);
}

/** One question per visit. Without an answer everything keeps its last known place. */
function ask(): void {
  if (isAsked) return;
  isAsked = true;
  request("/api/switches")
    .then((response) => readJson<SwitchBoard>(response))
    .then(
      (board) => {
        off = new Set(board.off);
        deviceStorage.write(STORAGE_KEY, board.off.join());
        for (const listener of listeners) listener();
      },
      () => undefined,
    );
}
