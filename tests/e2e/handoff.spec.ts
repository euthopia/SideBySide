import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { createInvitation, openPhone } from "./booth.ts";

async function withoutCamera(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("No device", "NotFoundError"));
  });
}

/** What the code on the screen says, through the button for people who can't scan it. */
async function linkFor(computer: Page): Promise<string> {
  await computer.getByRole("button", { name: "Continue on my phone" }).click();
  await expect(computer.getByRole("img", { name: /A code for your phone/ })).toBeVisible();
  await computer.getByRole("button", { name: "Copy the link instead" }).click();
  await expect(computer.getByRole("button", { name: "Copied" })).toBeVisible();
  return computer.evaluate(() => navigator.clipboard.readText());
}

test("a host without a camera carries the same booth on to their phone", async ({ browser }) => {
  const computer = await openPhone(browser);
  await withoutCamera(computer.context);
  await computer.page.goto("/invite");
  await computer.page.getByLabel("Your first name").fill("Mia");
  await computer.page.getByRole("button", { name: "Create invitation" }).click();
  await expect(computer.page.getByRole("heading", { name: /no camera here/ })).toBeVisible();
  const link = await linkFor(computer.page);

  const phone = await openPhone(browser);
  await phone.page.goto(link);
  await expect(phone.page.getByRole("heading", { name: "Carry on here" })).toBeVisible();
  expect(new URL(phone.page.url()).hash).toBe("");
  await phone.page.getByRole("button", { name: "Open my booth" }).click();
  await expect(phone.page.getByRole("heading", { name: "Invite your other half" })).toBeVisible();
  await expect(phone.page.getByText("From Mia")).toBeVisible();
  await expect(
    computer.page.getByRole("heading", { name: "The booth is open somewhere else" }),
  ).toBeVisible();
});

test("a guest without a camera keeps their name on the way to their phone", async ({ browser }) => {
  const host = await openPhone(browser);
  const { code } = await createInvitation(host.page, "Mia");
  const computer = await openPhone(browser);
  await withoutCamera(computer.context);
  await computer.page.goto("/code");
  await computer.page.getByLabel("Code from your host").fill(code);
  await computer.page.getByRole("button", { name: "Find the booth" }).click();
  await computer.page.getByLabel("Your first name").fill("Jay");
  await computer.page.getByRole("button", { name: "Check my camera" }).click();
  const link = await linkFor(computer.page);

  const phone = await openPhone(browser);
  await phone.page.goto(link);
  await expect(phone.page.getByLabel("Your first name")).toHaveValue("Jay");
});

test("a damaged or expired code explains itself", async ({ page }) => {
  await page.goto("/continue#%E0%A4%A");
  await expect(page.getByRole("heading", { name: "This code has run out" })).toBeVisible();
});
