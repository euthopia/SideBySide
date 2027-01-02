import { expect, test } from "@playwright/test";

for (const path of ["/solo", "/heart", "/trip"]) {
  test(`${path} shows a grid while photos are taken`, async ({ page }) => {
    await page.goto(path);
    const first = page.getByRole("button", { name: "Take the first photo" });
    if (path === "/trip") await first.click();
    const grid = page.getByTestId("grid");
    await expect(grid).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Booth settings" }).click();
    await page.getByRole("switch", { name: "Grid" }).click();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(grid).toHaveCount(0);
    // It stays off for next time.
    await page.reload();
    if (path === "/trip") await first.click();
    await expect(page.getByRole("button", { name: "Booth settings" })).toBeVisible();
    await expect(grid).toHaveCount(0);
  });
}
