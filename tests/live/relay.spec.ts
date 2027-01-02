import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { createInvitation, knockWithCode, openPhone } from "../e2e/booth.ts";

declare global {
  interface Window {
    calls: RTCPeerConnection[];
  }
}

/** Behaves like a network that blocks every direct connection, so only the relay is left. */
async function allowOnlyTheRelay(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const Direct = window.RTCPeerConnection;
    window.calls = [];
    window.RTCPeerConnection = class extends Direct {
      constructor(configuration?: RTCConfiguration) {
        super({ ...configuration, iceTransportPolicy: "relay" });
        window.calls.push(this);
      }
    };
  });
}

/** Video bytes received so far over a connection whose own end is the relay. */
const relayedVideoBytes = (page: Page): Promise<number> =>
  page.evaluate(async () => {
    let bytes = 0;
    for (const call of window.calls) {
      const stats = [...(await call.getStats()).values()];
      const isRelayed = stats.some(
        (pair) =>
          pair.type === "candidate-pair" &&
          pair.nominated &&
          pair.state === "succeeded" &&
          stats.find(({ id }) => id === pair.localCandidateId)?.candidateType === "relay",
      );
      const video = stats.find(({ type, kind }) => type === "inbound-rtp" && kind === "video");
      if (isRelayed) bytes += video?.bytesReceived ?? 0;
    }
    return bytes;
  });

test("live video reaches both people through the relay alone", async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  for (const { context } of [host, guest]) await allowOnlyTheRelay(context);

  const { code } = await createInvitation(host.page, "Mia");
  await knockWithCode(guest.page, code, "Jay");
  await host.page.getByRole("button", { name: "Let in" }).click();

  for (const { page } of [host, guest]) {
    await expect.poll(() => relayedVideoBytes(page), { timeout: 30_000 }).toBeGreaterThan(50_000);
    const before = await relayedVideoBytes(page);
    await expect.poll(() => relayedVideoBytes(page)).toBeGreaterThan(before);
  }
  for (const { context } of [host, guest]) await context.close();
});
