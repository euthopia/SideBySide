import { expect, type Locator, type Page, test } from "@playwright/test";

/** Puts a finger on something and moves it sideways, by a part of its width. */
async function slide(page: Page, target: Locator, from: number, by: number): Promise<void> {
  const box = await target.boundingBox();
  if (!box) throw new Error("There is nothing to slide");
  const x = box.x + box.width * from;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + box.width * by, y, { steps: 8 });
  await page.mouse.up();
}

test("a slide takes the photo, and a flick says what becomes of it", async ({ page }) => {
  test.slow();
  await page.goto("/solo");
  const shutter = page.getByRole("button", { name: "Slide to shoot" });
  await expect(shutter).toBeEnabled({ timeout: 15_000 });

  // Letting go halfway is a change of mind.
  await slide(page, shutter, 0.05, 0.4);
  await expect(page.getByRole("button", { name: "Pause" })).toHaveCount(0);
  await expect(page.getByText("1 of 4")).toBeVisible();

  await slide(page, shutter, 0.05, 0.9);
  const first = page.getByRole("img", { name: "Photo 1, just taken" });
  await expect(first).toBeVisible({ timeout: 20_000 });

  // A small push does nothing. Left takes it again, and then there are two to choose from.
  await slide(page, first, 0.5, -0.1);
  await expect(first).toBeVisible();
  await slide(page, first, 0.7, -0.5);
  await page.getByRole("button", { name: "Use the new one" }).click({ timeout: 20_000 });
  await expect(page.getByText("2 of 4")).toBeVisible();

  await slide(page, shutter, 0.05, 0.9);
  const second = page.getByRole("img", { name: "Photo 2, just taken" });
  await expect(second).toBeVisible({ timeout: 20_000 });
  await slide(page, second, 0.3, 0.5);
  await expect(page.getByText("3 of 4")).toBeVisible();
});

test("portrait photos make a taller print, and one can be taken again once it is finished", async ({
  page,
}) => {
  test.slow();
  await page.goto("/sample");
  await page.getByRole("button", { name: "Landscape photos" }).click();
  await expect(page.getByRole("button", { name: "Portrait photos" })).toBeVisible();
  await page.getByRole("radio", { name: "Auto" }).check({ force: true });
  await page.getByRole("button", { name: "Slide to start" }).click();
  await page.getByRole("button", { name: "Choose a frame" }).click({ timeout: 90_000 });
  await page.getByRole("button", { name: "Print the strip" }).click();
  await expect(page.getByRole("button", { name: "Save strip" })).toBeEnabled({ timeout: 15_000 });

  const print = page.getByRole("img", { name: "Your finished strip" });
  const size = () =>
    print.evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight]);
  await expect.poll(async () => (await size())[0]).toBeGreaterThan(3000);
  const [width = 1, height = 0] = await size();
  expect(height / width).toBeGreaterThan(1.4);
  expect(height / width).toBeLessThan(1.6);

  await page.getByRole("button", { name: "Retake a photo" }).click();
  await page.getByRole("button", { name: "Photo 2", exact: true }).click();
  await page.getByRole("button", { name: "Retake photo 2" }).click();
  await page.getByRole("button", { name: "Use the new one" }).click({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Choose a frame" })).toBeVisible();
});
