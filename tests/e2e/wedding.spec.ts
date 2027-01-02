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
  await guest.getByLabel("Who it’s from").fill("Theo");
  await guest.getByRole("switch", { name: /Show it on the big screen/ }).click();
  await guest.getByRole("button", { name: "Everyone agrees, give it" }).click();
  await expect(
    guest.getByRole("heading", { name: "Your strip is with Amelia & Jay" }),
  ).toBeVisible();

  // Taking it back may be about the screen, so they are asked again.
  await guest.getByRole("button", { name: "Take it back" }).click();
  await guest.getByRole("button", { name: "Give a copy" }).click();
  const forEveryone = guest.getByRole("switch", { name: /Show it on the big screen/ });
  await expect(forEveryone).not.toBeChecked();
  await forEveryone.click();
  await guest.getByRole("button", { name: "Everyone agrees, give it" }).click();
  await expect(guest.getByRole("button", { name: "Take it back" })).toBeVisible();

  // Somebody else gives one too, and doesn’t want the room to see it.
  await guest.getByRole("button", { name: "Make another" }).click();
  await guest.getByRole("button", { name: "Slide to start" }).click();
  await guest.getByRole("button", { name: "Choose a frame" }).click({ timeout: 90_000 });
  await guest.getByRole("button", { name: "Print the strip" }).click();
  await guest.getByRole("button", { name: "Give a copy" }).click({ timeout: 20_000 });
  await guest.getByLabel("Who it’s from").fill("Nina");
  await guest.getByRole("button", { name: "Everyone agrees, give it" }).click();
  await expect(
    guest.getByRole("heading", { name: "Your strip is with Amelia & Jay" }),
  ).toBeVisible();

  await couple.reload();
  await expect(couple.getByText("2 strips from 1 guest")).toBeVisible();
  await couple.getByRole("button", { name: "Open the big screen" }).click();
  const theirs = couple.getByRole("button", { name: /A strip from Theo/ });
  await expect(theirs).toBeVisible({ timeout: 15_000 });
  await expect(couple.getByRole("img", { name: /Nina/ })).toHaveCount(0);

  await theirs.click();
  await couple.getByRole("button", { name: "Take it down" }).click();
  await expect(couple.getByText("The first strip goes here.")).toBeVisible();
  await couple.getByRole("button", { name: "Close the big screen" }).click();
  // Closing uses up its entry in the history, which takes the browser a moment.
  await expect.poll(() => couple.evaluate(() => Object.keys(history.state ?? {}))).toEqual([]);
  await couple.reload();
  await couple.getByRole("button", { name: "Open the big screen" }).click();
  await expect(couple.getByText("The first strip goes here.")).toBeVisible();
  await couple.goBack();
  await expect(couple.getByText("2 strips from 1 guest")).toBeVisible();
});
