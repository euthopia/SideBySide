import type { LedgerSummary } from "@shared/ledger/protocol.ts";
import type { SwitchBoard, SwitchName } from "@shared/switches.ts";
import { readJson, request } from "./http.ts";

/** What only the owner may ask. The password travels in a header and is never stored here. */

const asOwner = (password: string) => ({ authorization: `Bearer ${password}` });

export const readLedger = async (password: string): Promise<LedgerSummary> =>
  readJson(await request("/api/admin/ledger", { headers: asOwner(password) }));

/** Straight from the server, because a browser may hold on to the public answer for a minute. */
export const readSwitches = async (): Promise<SwitchBoard> =>
  readJson(await request("/api/switches", { cache: "no-store" }));

export async function setSwitch(
  password: string,
  name: SwitchName,
  on: boolean,
): Promise<SwitchBoard> {
  const response = await request(`/api/admin/switches/${name}`, {
    method: "PUT",
    headers: { ...asOwner(password), "content-type": "application/json" },
    body: JSON.stringify({ on }),
  });
  return readJson(response);
}
