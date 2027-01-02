import { expect, test } from "@playwright/test";

/** A release takes the old files away, and somebody may still have the old page open. */

test("a page that is gone after an update comes back by itself", async ({ page }) => {
  let isUpdated = false;
  await page.route(/assets\/StudioScreen.*\.js/, (route) =>
    isUpdated ? route.continue() : route.fulfill({ status: 404 }),
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Only a real reload brings the new page, and moving within the old one does not.
  page.on("request", (request) => {
    if (request.isNavigationRequest()) isUpdated = true;
  });
  await page.getByRole("link", { name: "Studio", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Studio", level: 1 })).toBeVisible();
});

test("a page that stays broken says so instead of reloading for ever", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.route(/assets\/StudioScreen.*\.js/, (route) => route.fulfill({ status: 404 }));
  await page.getByRole("link", { name: "Studio", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "This page didn’t load" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("a code that can’t be drawn leaves everything around it alone", async ({ page }) => {
  await page.route(/assets\/QrCode.*\.js/, (route) => route.fulfill({ status: 404 }));
  await page.goto("/party");
  await page.getByLabel("Name of the party").fill("Mia turns thirty");
  await page.getByLabel("Your first name").fill("Mia");
  await page.getByRole("button", { name: "Make the sign" }).click();
  await expect(page.getByText("The code didn’t load. Use the link instead.").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy the link" })).toBeVisible();
});
