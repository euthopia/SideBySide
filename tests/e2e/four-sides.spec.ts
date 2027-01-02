import { expect, test } from "@playwright/test";

test("one person shows four sides and puts one on a cover", async ({ page }) => {
  test.slow();
  await page.goto("/solo/four-sides");
  await expect(page.getByText("1 of 4, sweet")).toBeVisible();
  await page.getByRole("radio", { name: "Auto" }).check({ force: true });
  await page.getByRole("button", { name: "Slide to start" }).click();
  await expect(page.getByText("2 of 4, cool")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Choose a frame" }).click({ timeout: 70_000 });
  await page.getByRole("button", { name: "Print the strip" }).click();

  await expect(page.getByRole("button", { name: "Save strip" })).toBeEnabled({ timeout: 15_000 });
  await page.getByRole("radio", { name: "Cover" }).check({ force: true });
  const cover = page.getByRole("img", { name: /on the front of a magazine/ });
  await expect(cover).toBeVisible({ timeout: 15_000 });
  const first = await cover.getAttribute("src");

  await page.getByRole("combobox", { name: "Title" }).selectOption("Write my own");
  await page.getByLabel("Your title").fill("Mia at thirty");
  await page.getByRole("radio", { name: "3", exact: true }).check({ force: true });
  await expect.poll(() => cover.getAttribute("src")).not.toBe(first);
  const save = page.getByRole("button", { name: "Save cover" });
  await expect(save).toBeEnabled({ timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(download.suggestedFilename()).toBe("side-by-side-cover.jpg");
});
