import { expect, test } from "@playwright/test";

/** On a phone, Back is a swipe away, and it must never throw away what somebody made. */

test("Back asks before a strip is lost, as often as it is pressed", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Use one phone" }).click();
  await page.getByRole("button", { name: "Slide to shoot" }).click();
  await page.getByRole("button", { name: "Keep this one" }).click({ timeout: 15_000 });
  for (let press = 1; press <= 2; press++) {
    await page.goBack();
    await page.getByRole("button", { name: "Stay" }).click();
    await expect(page.getByText("2 of 4")).toBeVisible();
  }
  await page.goBack();
  await page.getByRole("button", { name: "Leave", exact: true }).click();
  await expect(page).toHaveURL("/");
});

test("Back goes one step back inside a page, and then off it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /On a trip/ }).click();
  const start = page.getByRole("button", { name: "Take the first photo" });
  await start.click();
  await expect(page.getByRole("button", { name: "Slide to shoot" })).toBeVisible();
  await page.goBack();
  await expect(start).toBeVisible();

  // Leaving by the button instead leaves nothing behind that Back would have to get through.
  await start.click();
  await page.getByRole("button", { name: "Leave the booth" }).click();
  await expect(start).toBeVisible();
  await page.waitForTimeout(300);
  await page.goBack();
  await expect(page).toHaveURL("/");
});

test("Back from a party’s booth leads to the party", async ({ page, context }) => {
  await context.grantPermissions(["camera", "clipboard-read", "clipboard-write"]);
  await page.goto("/party");
  await page.getByLabel("Name of the party").fill("Mia turns thirty");
  await page.getByLabel("Your first name").fill("Mia");
  await page.getByRole("button", { name: "Make the sign" }).click();
  await page.getByRole("button", { name: "Copy the link" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto("about:blank");
  await page.goto(link);
  await page.getByRole("button", { name: "Open the booth" }).click();
  await expect(page.getByRole("button", { name: "Slide to shoot" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Take a strip for Mia" })).toBeVisible();
});

test("finishing two steps at once goes back no further than the page they were on", async ({
  page,
}) => {
  await page.goto("/days");
  await page.getByLabel("Your first name").fill("Mina");
  await page.getByRole("button", { name: "Start Day by Day" }).click();
  await page.getByRole("button", { name: "Take my half" }).click();
  await page.getByRole("button", { name: "Slide to take my half" }).click();
  await page.getByRole("button", { name: /^Add it/ }).click({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Yours is in" })).toBeVisible();
  await expect(page).toHaveURL(/\/days\//);
});
