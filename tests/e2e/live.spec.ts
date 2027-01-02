import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import {
  createInvitation,
  knockWithCode,
  openPhone,
  takeFourInARow,
  takeFourShots,
} from "./booth.ts";

test.describe.configure({ mode: "parallel" });

async function approve(phone: Page): Promise<void> {
  const button = phone.getByRole("button", { name: "This looks good" });
  await expect(button).toBeEnabled({ timeout: 15_000 });
  await button.click();
}

async function saveStrip(phone: Page): Promise<Buffer> {
  const save = phone.getByRole("button", { name: "Save strip" });
  await expect(save).toBeEnabled({ timeout: 15_000 });
  const [download] = await Promise.all([phone.waitForEvent("download"), save.click()]);
  return readFile(await download.path());
}

test("two people in two places finish and keep the same strip", async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);

  const { code } = await createInvitation(host.page, "Mia");
  await knockWithCode(guest.page, code, "Jay");
  await expect(guest.page.getByRole("heading", { name: /Mia/ })).toBeVisible();

  await expect(host.page.getByRole("heading", { name: "Jay would like to come in" })).toBeVisible();
  await host.page.getByRole("button", { name: "Let in" }).click();

  await takeFourShots(host.page, guest.page);
  await guest.page.getByRole("button", { name: "Choose a frame" }).click();

  await expect(host.page.getByRole("heading", { name: "Choose a frame" })).toBeVisible();
  await host.page.getByRole("radio", { name: "Picnic Club" }).click({ force: true });
  await expect(guest.page.getByRole("heading", { name: "Picnic Club" })).toBeVisible();

  await approve(host.page);
  await approve(guest.page);

  const [hostStrip, guestStrip] = [await saveStrip(host.page), await saveStrip(guest.page)];
  expect(hostStrip.subarray(0, 2).toString("hex")).toBe("ffd8");
  expect(hostStrip.equals(guestStrip)).toBe(true);

  await host.page.getByRole("button", { name: "Ask to share the strip" }).click();
  await guest.page.getByRole("button", { name: "No", exact: true }).click();
  await expect(host.page.getByText(/Jay is keeping the strip between you two/)).toBeVisible();
});

test("a reload in the middle of a session loses nothing", async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const { code } = await createInvitation(host.page, "Mia");
  await knockWithCode(guest.page, code, "Jay");
  await host.page.getByRole("button", { name: "Let in" }).click();
  await takeFourShots(host.page, guest.page);

  await guest.page.reload();
  await expect(guest.page.getByRole("button", { name: "Choose a frame" })).toBeEnabled({
    timeout: 20_000,
  });
  await guest.page.getByRole("button", { name: "Choose a frame" }).click();
  await approve(guest.page);
  await approve(host.page);
  expect((await saveStrip(guest.page)).byteLength).toBeGreaterThan(50_000);
});

test("a guest who is turned away never sees the host", async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const { code } = await createInvitation(host.page, "Mia");
  await knockWithCode(guest.page, code, "Jay");
  await host.page.getByRole("button", { name: "Not now" }).click();
  await expect(guest.page.getByRole("heading", { name: "Not this time" })).toBeVisible();
  await expect(host.page.getByRole("heading", { name: "Invite your other half" })).toBeVisible();
});

test("the strip still finishes when the phones cannot connect directly", async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  for (const { context } of [host, guest]) {
    await context.addInitScript(() => {
      RTCPeerConnection.prototype.addIceCandidate = async () => undefined;
      Object.defineProperty(RTCPeerConnection.prototype, "localDescription", {
        get() {
          const description = this.pendingLocalDescription ?? this.currentLocalDescription;
          return (
            description && {
              type: description.type,
              sdp: description.sdp.replace(/a=candidate.*\r\n/g, ""),
            }
          );
        },
      });
    });
  }
  const { code } = await createInvitation(host.page, "Mia");
  await knockWithCode(guest.page, code, "Jay");
  await host.page.getByRole("button", { name: "Let in" }).click();
  await takeFourShots(host.page, guest.page);
  await host.page.getByRole("button", { name: "Choose a frame" }).click();
  await approve(host.page);
  await approve(guest.page);
  expect((await saveStrip(host.page)).byteLength).toBeGreaterThan(50_000);
});

test("the two of them can keep a video of the strip", async ({ browser }) => {
  test.setTimeout(240_000);
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const { code } = await createInvitation(host.page, "Mia");
  await knockWithCode(guest.page, code, "Jay");
  await host.page.getByRole("button", { name: "Let in" }).click();
  await takeFourInARow(host.page, guest.page);
  await host.page.getByRole("button", { name: "Choose a frame" }).click();
  await approve(host.page);
  await approve(guest.page);

  await host.page.getByRole("radio", { name: "Video" }).click({ force: true });
  const save = host.page.getByRole("button", { name: "Save video" });
  await expect(save).toBeVisible({ timeout: 150_000 });
  const film = await host.page
    .locator("video[aria-label*='finished strip']")
    .evaluate(async (video: HTMLVideoElement) => {
      if (video.readyState < 1)
        await new Promise((seen) => video.addEventListener("loadedmetadata", seen));
      return { width: video.videoWidth, height: video.videoHeight, seconds: video.duration };
    });
  expect(film).toMatchObject({ width: 1080, height: 1920 });
  expect(film.seconds).toBeCloseTo(8, 1);

  const [download] = await Promise.all([host.page.waitForEvent("download"), save.click()]);
  expect(download.suggestedFilename()).toBe("side-by-side.mp4");
  const mp4 = await readFile(await download.path());
  expect(mp4.subarray(4, 8).toString()).toBe("ftyp");
  expect(mp4.byteLength).toBeLessThan(16_000_000);

  await host.page.getByRole("button", { name: "Ask to share the video" }).click();
  await expect(guest.page.getByText("Mia would like to share the video.")).toBeVisible();
});
