import { readFile } from "node:fs/promises";
import { type Download, expect, type Page, test } from "@playwright/test";

/** What somebody finds in their photos, in pixels. */
async function sizeOf(page: Page, saved: Download): Promise<number[]> {
  const file = (await readFile(await saved.path())).toString("base64");
  return page.evaluate(async (bytes) => {
    const picture = new Blob([Uint8Array.from(atob(bytes), (byte) => byte.charCodeAt(0))]);
    const { width, height } = await createImageBitmap(picture);
    return [width, height];
  }, file);
}

test("one phone makes a touched-up strip without uploading a photo", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(`${request.method()} ${request.url()}`);
  });

  await page.goto("/");
  await page.getByRole("link", { name: "Use one phone" }).click();
  const ownPicture = page.getByLabel("Your camera");
  const streamId = () =>
    ownPicture.evaluate((video: HTMLVideoElement) => (video.srcObject as MediaStream | null)?.id);
  const plain = await streamId();
  await page.getByRole("button", { name: "Retouch" }).click();
  await expect(page.getByRole("button", { name: "Touch-up: soft" })).toBeVisible();
  await expect.poll(streamId).not.toBe(plain);
  await page.getByRole("button", { name: "Slide to shoot" }).click();
  await expect(page.getByText("Find your pose")).toBeVisible();

  // Nothing happens to a photo until somebody says so, and the first take outlives a retake.
  await expect(page.getByRole("heading", { name: "How’s this one?" })).toBeVisible({
    timeout: 15_000,
  });
  await page.getByRole("button", { name: "Retake" }).click();
  await page.getByRole("button", { name: "Keep the earlier one" }).click({ timeout: 15_000 });
  await expect(page.getByText("2 of 4")).toBeVisible();
  for (let photo = 2; photo <= 3; photo++) {
    await page.getByRole("button", { name: "Slide to shoot" }).click();
    await page.getByRole("button", { name: "Keep this one" }).click({ timeout: 15_000 });
  }
  await page.getByRole("button", { name: "Slide to shoot" }).click();
  await page.getByRole("button", { name: "Choose a frame" }).click({ timeout: 45_000 });
  await page.getByRole("button", { name: /Print|This looks good/ }).click();

  const save = page.getByRole("button", { name: "Save strip" });
  await expect(save).toBeEnabled({ timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(download.suggestedFilename()).toMatch(/\.jpe?g$/);
  expect(await sizeOf(page, download)).toEqual([2160, 6480]);
  await expect(page.getByText("Take one with someone far away").first()).toBeVisible();

  // The same photos two by two, as a GIF, and a copy with something on it.
  await page.getByRole("radio", { name: "Square" }).click({ force: true });
  await expect(page.getByRole("button", { name: "Save square" })).toBeEnabled({ timeout: 15_000 });
  await page.getByRole("radio", { name: "GIF" }).click({ force: true });
  const saveGif = page.getByRole("button", { name: "Save GIF" });
  await expect(saveGif).toBeEnabled({ timeout: 30_000 });
  const [gif] = await Promise.all([page.waitForEvent("download"), saveGif.click()]);
  expect((await sizeOf(page, gif))[0]).toBe(1080);
  await page.getByRole("button", { name: "Add stickers" }).click();
  await page.getByRole("button", { name: "Add Kitten ears" }).click();
  await page.getByRole("button", { name: "Bigger" }).click();
  const [stickered] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Save with stickers" }).click(),
  ]);
  expect(stickered.suggestedFilename()).toBe("side-by-side-stickers.jpg");
  await page.getByRole("button", { name: "Remove Kitten ears" }).click();
  await expect(page.getByRole("button", { name: "Save with stickers" })).toBeDisabled();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /^Kitten ears/ })).toBeVisible();
  await page.getByRole("button", { name: "Back to your strip" }).click();

  // The first finished picture earns the first look.
  await expect(page.getByText("New for Pip and Fig: Varsity jacket")).toBeVisible();
  await page.goto("/wardrobe");
  await page.getByRole("button", { name: "Varsity jacket", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pip, in the varsity jacket" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Strawberry dress, after 2 pictures" }),
  ).toBeDisabled();
  expect(uploads).toEqual([]);
});

test("on the smallest phone, everything to press after the photos is on the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/solo");
  const isWhole = (label: string) =>
    page.getByText(label, { exact: true }).evaluate((text) => text.scrollWidth <= text.clientWidth);
  await expect(page.getByRole("button", { name: "Slide to shoot" })).toBeVisible();
  expect(await isWhole("Retouch")).toBe(true);
  for (let photo = 1; photo <= 3; photo++) {
    await page.getByRole("button", { name: "Slide to shoot" }).click();
    await page.getByRole("button", { name: "Keep this one" }).click({ timeout: 15_000 });
  }
  await page.getByRole("button", { name: "Slide to shoot" }).click();
  const next = page.getByRole("button", { name: "Choose a frame" });
  await expect(next).toBeVisible({ timeout: 45_000 });
  await expect(next).toBeInViewport({ ratio: 1 });
});
