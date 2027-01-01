import { expect, test } from "@playwright/test";

test("one phone makes a strip without uploading a photo", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(`${request.method()} ${request.url()}`);
  });

  await page.goto("/");
  await page.getByRole("link", { name: "Use one phone" }).click();
  await page.getByRole("button", { name: /^Start/ }).click();
  await page.getByRole("button", { name: "Choose a frame" }).click({ timeout: 45_000 });
  await page.getByRole("button", { name: /Print|This looks good/ }).click();

  const save = page.getByRole("button", { name: "Save strip" });
  await expect(save).toBeEnabled({ timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(download.suggestedFilename()).toMatch(/\.jpe?g$/);
  await expect(page.getByText("Take one with someone far away").first()).toBeVisible();
  expect(uploads).toEqual([]);
});
