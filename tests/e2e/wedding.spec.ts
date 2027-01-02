import { expect, test } from "@playwright/test";
import { openPhone } from "./booth.ts";

test("a couple plans a wedding, and every strip carries their names", async ({ browser }) => {
  test.slow();
  const { page: couple } = await openPhone(browser);
  await couple.goto("/party?wedding");
  await expect(
    couple.getByRole("heading", { name: "A photobooth for your wedding" }),
  ).toBeVisible();
  await expect(couple.getByLabel("Your first name")).toHaveCount(0);
  await couple.getByRole("button", { name: "Make the sign" }).click();
  await expect(couple.getByText("Guests need to know whose day it is.")).toBeVisible();
  await expect(couple.getByLabel("Your names")).toBeFocused();
  await couple.getByLabel("Your names").fill("Amelia & Jay");
  await couple.getByRole("radio", { name: "Sunday Morning" }).check({ force: true });
  await couple.getByRole("button", { name: "Make the sign" }).click();
  await expect(couple.getByRole("heading", { name: "Amelia & Jay" })).toBeVisible();
  await couple.getByRole("button", { name: "Copy the link" }).click();
  const link = await couple.evaluate(() => navigator.clipboard.readText());

  const { page: guest } = await openPhone(browser);
  await guest.goto(link);
  await expect(guest.getByRole("heading", { name: "Take a strip for Amelia & Jay" })).toBeVisible();
  await guest.getByRole("button", { name: "Open the booth" }).click();
  await guest.getByRole("radio", { name: "Auto" }).check({ force: true });
  await guest.getByRole("button", { name: "Slide to start" }).click();
  await guest.getByRole("button", { name: "Choose a frame" }).click({ timeout: 90_000 });
  await expect(guest.getByRole("radio", { name: "Sunday Morning" })).toBeChecked();
  // The names and the day are the couple’s, so there is nothing to fill in.
  await expect(guest.getByText("Details", { exact: true })).toHaveCount(0);
  await guest.getByRole("button", { name: "Print the strip" }).click();
  await guest.getByRole("button", { name: "Give a copy" }).click({ timeout: 20_000 });
  await guest.getByRole("button", { name: "Everyone agrees, give it" }).click();
  await expect(
    guest.getByRole("heading", { name: "Your strip is with Amelia & Jay" }),
  ).toBeVisible();
});
