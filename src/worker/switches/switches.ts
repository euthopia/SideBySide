import type { SwitchName } from "@shared/switches.ts";
import { HttpError } from "../http/errors.ts";
import { ledgerObject } from "../objects.ts";

/** An unreachable switchboard leaves everything on: it may not take the product down with it. */
export async function switchedOff(): Promise<readonly SwitchName[]> {
  try {
    return await ledgerObject().switchedOff();
  } catch (error) {
    console.error("The switches could not be read", error);
    return [];
  }
}

/** For starting something new. What people have already started carries on regardless. */
export async function assertSwitchedOn(name: SwitchName): Promise<void> {
  if ((await switchedOff()).includes(name)) throw new HttpError(503, "switched-off");
}
