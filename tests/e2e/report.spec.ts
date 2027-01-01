import { expect, test } from "@playwright/test";

test("someone without an account can send a report", async ({ page }) => {
  await page.goto("/report");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText("Choose what happened to continue.")).toBeVisible();

  await page.getByLabel("I’m in a photo and want it removed").click();
  await page.getByLabel("Tell us more (optional)").fill("Sent from a browser test.");
  const [answer] = await Promise.all([
    page.waitForResponse("**/api/reports"),
    page.getByRole("button", { name: "Send report" }).click(),
  ]);
  expect(answer.status()).toBe(202);
  await expect(page.getByRole("heading", { name: "Your report is in" })).toBeVisible();
});
