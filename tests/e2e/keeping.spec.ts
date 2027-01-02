import { expect, type Page, test } from "@playwright/test";
import { drawnPicture } from "./pictures.ts";

/** From four photos somebody has, which is quicker than four countdowns. */
async function openFrames(page: Page): Promise<void> {
  const picture = Buffer.from(await drawnPicture(page, 1200, 900), "base64");
  await page.goto("/solo");
  await page
    .getByTestId("own-photos")
    .setInputFiles(
      [1, 2, 3, 4].map((n) => ({ name: `${n}.jpg`, mimeType: "image/jpeg", buffer: picture })),
    );
  await page.getByRole("button", { name: "Choose a frame" }).click();
}

test("a strip that isn’t saved is never lost by accident, and one that is can be left", async ({
  page,
}) => {
  await openFrames(page);
  // Back goes where the arrow on this page goes.
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Your four photos" })).toBeVisible();
  await page.getByRole("button", { name: "Choose a frame" }).click();

  // Typed and not tapped.
  await page.getByRole("tab", { name: "Details" }).click();
  await page.getByRole("combobox", { name: "City" }).fill("london");
  await page.getByRole("switch", { name: "Show the date" }).focus();
  await expect(page.getByRole("button", { name: "Remove London" })).toBeVisible();
  await page.getByRole("button", { name: "Print the strip" }).click();

  await page.getByRole("button", { name: "Add stickers" }).click({ timeout: 20_000 });
  await page.getByRole("button", { name: "Add Cherries" }).click();
  await page.goBack();
  await page.getByRole("button", { name: "Add stickers" }).click();
  await expect(page.getByRole("button", { name: /^Cherries\./ })).toBeVisible();
  await page.getByRole("button", { name: "Back to your strip" }).click();

  await page.getByRole("button", { name: "Make another" }).click();
  await page.getByRole("button", { name: "Keep this one" }).click();
  await page.getByRole("button", { name: "Leave the booth" }).click();
  await page.getByRole("button", { name: "Stay" }).click();

  await page.getByRole("button", { name: "Save strip" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await page.getByRole("button", { name: "Leave the booth" }).click();
  await expect(page.getByRole("heading", { name: "Two cities, one strip." })).toBeVisible();
});

test("the main button stays on the screen of a short phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await openFrames(page);
  const isOnScreen = async (name: string) => {
    const box = await page.getByRole("button", { name }).boundingBox();
    return box !== null && box.y + box.height <= 664;
  };
  await page.getByRole("tab", { name: "Film" }).click();
  await page.getByRole("radio", { name: "Milk Tea 02" }).check({ force: true });
  // Nothing stands over it, or this press would not land.
  await page.getByRole("radio", { name: "A little" }).click();
  expect(await isOnScreen("Print the strip")).toBe(true);
  await page.getByRole("button", { name: "Print the strip" }).click();
  await page.getByRole("button", { name: "Save strip" }).waitFor({ timeout: 20_000 });
  expect(await isOnScreen("Save strip")).toBe(true);
});
