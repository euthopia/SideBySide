import type { SwitchName } from "@shared/switches.ts";
import { useSyncExternalStore } from "react";
import { isOn, subscribe } from "./switchboard.ts";

/** Whether an extra is on at the moment. Anything a person has already started ignores this. */
export const useIsOn = (name: SwitchName): boolean =>
  useSyncExternalStore(subscribe, () => isOn(name));
