import { expect, test } from "@playwright/test";

test("one phone takes six photos, turns the film down and prints them two by three", async ({
  page,
}) => {
  test.slow();
  await page.goto("/sample");
  await page.getByRole("button", { name: "Booth settings" }).click();
  await page.getByRole("radio", { name: "6", exact: true }).check({ force: true });
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByText("1 of 6")).toBeVisible();
  await page.getByRole("radio", { name: "Auto" }).check({ force: true });
  await page.getByRole("button", { name: "Slide to start" }).click();
  await expect(page.getByRole("heading", { name: "Your six photos" })).toBeVisible({
    timeout: 90_000,
  });
  await page.getByRole("button", { name: "Choose a frame" }).click();

  // There is nothing to turn down until a film is on.
  await page.getByText("Film", { exact: true }).first().click();
  await expect(page.getByRole("radio", { name: "A little" })).toHaveCount(0);
  await page.getByRole("radio", { name: /Tokyo 2004/ }).check({ force: true });
  await page.getByRole("radio", { name: "A little" }).check({ force: true });
  await page.getByRole("button", { name: "Print the strip" }).click();

  const save = page.getByRole("button", { name: "Save strip" });
  await expect(save).toBeEnabled({ timeout: 15_000 });
  await expect(page.getByRole("radio", { name: "Square" })).toHaveCount(0);
  const print = page.getByRole("img", { name: /strip/i }).first();
  const shape = await print.evaluate((image: HTMLImageElement) => [
    image.naturalWidth,
    image.naturalHeight / image.naturalWidth,
  ]);
  expect(shape[0]).toBe(3240);
  expect(shape[1]).toBeLessThan(1.6);
});
