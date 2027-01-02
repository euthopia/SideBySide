import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { openPhone } from "./booth.ts";

/** Takes the whole strip on one phone, up to the screen where it can be kept. */
async function takeStrip(guest: Page): Promise<void> {
  for (let photo = 1; photo <= 4; photo++) {
    await guest.getByRole("button", { name: "Slide to shoot" }).click();
    const next = photo < 4 ? "Keep this one" : "Choose a frame";
    await guest.getByRole("button", { name: next }).click({ timeout: 45_000 });
  }
  await guest.getByRole("button", { name: /Print|This looks good/ }).click();
  await expect(guest.getByRole("button", { name: "Save strip" })).toBeEnabled({ timeout: 15_000 });
}

test("guests give a host their strips, and only the host can open them", async ({ browser }) => {
  const { page: host } = await openPhone(browser);
  await host.goto("/party");
  await host.getByRole("button", { name: "Make the sign" }).click();
  await expect(host.getByText("Give it a name for the sign.")).toBeVisible();
  await host.getByLabel("Name of the party").fill("Mia turns thirty");
  await host.getByLabel("Your first name").fill("Mia");
  await host.getByRole("button", { name: "Make the sign" }).click();
  await expect(host.getByRole("heading", { name: "Mia turns thirty" })).toBeVisible();
  await expect(host.getByRole("img", { name: /opens the party’s photobooth/ })).toBeVisible();
  await expect(host.getByText("No strips yet.")).toBeVisible();

  await host.getByRole("button", { name: "Copy the link" }).click();
  const guestLink = await host.evaluate(() => navigator.clipboard.readText());
  await host.getByRole("button", { name: "Copy my own link" }).click();
  const hostLink = await host.evaluate(() => navigator.clipboard.readText());

  const { page: guest } = await openPhone(browser);
  const sent: string[] = [];
  guest.on("request", (request) => sent.push(`${request.url()} ${request.postData() ?? ""}`));
  await guest.goto(guestLink);
  await expect(guest.getByRole("heading", { name: "Take a strip for Mia" })).toBeVisible();
  await guest.getByRole("button", { name: "Open the booth" }).click();
  await takeStrip(guest);
  await guest.getByRole("button", { name: "Give a copy" }).click();
  await guest.getByLabel("Who it’s from").fill("Theo");
  await guest.getByLabel("A few words for Mia").fill("Happy birthday");
  await guest.getByRole("button", { name: "Everyone agrees, give it" }).click();
  await expect(guest.getByRole("heading", { name: "Your strip is with Mia" })).toBeVisible();
  for (const readable of ["Happy birthday", new URL(guestLink).hash.slice(1)]) {
    expect(sent.join("\n")).not.toContain(readable);
  }

  // It is still given after a look at the stickers, so nobody gives the same strip twice.
  await guest.getByRole("button", { name: "Add stickers" }).click();
  await guest.getByRole("button", { name: "Back to your strip" }).click();
  await expect(guest.getByRole("heading", { name: "Your strip is with Mia" })).toBeVisible();

  await host.reload();
  await expect(host.getByText("1 strip from 1 guest")).toBeVisible();
  await host.getByRole("button", { name: "Strip 1, from Theo" }).click();
  const opened = host.getByRole("dialog");
  await expect(opened.getByText("Happy birthday")).toBeVisible();
  await expect(opened.getByRole("img", { name: "The strip they gave you" })).toBeVisible();
  await opened.getByRole("button", { name: "Close" }).click();
  const [saved] = await Promise.all([
    host.waitForEvent("download"),
    host.getByRole("button", { name: "Save the strip" }).click(),
  ]);
  expect(saved.suggestedFilename()).toBe("Mia turns thirty.zip");
  expect((await readFile(await saved.path())).includes("001 Theo.jpg")).toBe(true);

  // The same strip in a book, which is a real PDF with a cover and one page.
  await host.getByRole("button", { name: "Make a guest book" }).click();
  await expect(host.getByRole("img", { name: "The cover of the book" })).toBeVisible();
  await host.getByRole("button", { name: "Next page" }).click();
  await expect(host.getByRole("img", { name: "Page 2 of the book" })).toBeVisible();
  await host.getByRole("button", { name: "Make the book" }).click();
  const [book] = await Promise.all([
    host.waitForEvent("download"),
    host.getByRole("button", { name: "Save the book" }).click({ timeout: 30_000 }),
  ]);
  expect(book.suggestedFilename()).toBe("Mia turns thirty.pdf");
  const pdf = (await readFile(await book.path())).toString("latin1");
  expect(pdf).toMatch(/^%PDF-/);
  expect(pdf).toContain("/Count 2");
  await host.goBack();
  await expect(host.getByText("1 strip from 1 guest")).toBeVisible();

  // The same party from another browser, with nothing but the host's own link.
  const { page: laptop } = await openPhone(browser);
  await laptop.goto(hostLink);
  await expect(laptop.getByText("1 strip from 1 guest")).toBeVisible();

  // The guest changes their mind, and then the host closes the door.
  await guest.getByRole("button", { name: "Take it back" }).click();
  await expect(guest.getByRole("button", { name: "Give a copy" })).toBeVisible();
  await laptop.reload();
  await expect(laptop.getByText("No strips yet.")).toBeVisible();
  await laptop.getByRole("button", { name: "Settings" }).click();
  await laptop.getByRole("button", { name: "Stop taking strips" }).click();
  await expect(laptop.getByText("Nobody gave a strip.")).toBeAttached();
  await guest.getByRole("button", { name: "Give a copy" }).click();
  await guest.getByRole("button", { name: "Everyone agrees, give it" }).click();
  await expect(
    guest.getByText("No more strips for Mia, but yours is still here to save."),
  ).toBeVisible();

  await laptop.getByRole("button", { name: "Delete this party" }).click();
  await laptop.getByRole("button", { name: "Delete it" }).click();
  await expect(laptop).toHaveURL("/");
  await guest.goto("about:blank");
  await guest.goto(guestLink);
  await expect(
    guest.getByRole("heading", { name: "This party isn’t here any more" }),
  ).toBeVisible();
});

test("guests draw dares, swap one, and the booth asks for what is left", async ({ browser }) => {
  const { page } = await openPhone(browser);
  await page.goto("/party");
  await page.getByLabel("Name of the party").fill("Mia turns thirty");
  await page.getByLabel("Your first name").fill("Mia");
  await page.getByRole("button", { name: "Make the sign" }).click();
  await page.getByRole("button", { name: "Copy the link" }).click();
  const guestLink = await page.evaluate(() => navigator.clipboard.readText());
  const { page: guest } = await openPhone(browser);
  await guest.goto(guestLink);
  await guest.getByRole("button", { name: "Draw dares" }).click();

  await expect(guest.getByRole("heading", { name: "Draw your dares" })).toBeVisible();
  const cards = guest.getByRole("list").getByRole("paragraph");
  await expect(cards).toHaveText(["", "", "", ""]);
  await guest.getByRole("radio", { name: "Two of us" }).check({ force: true });
  await guest.getByRole("button", { name: "Turn over card 1" }).click();
  await expect(cards.first()).not.toBeEmpty();
  await expect(guest.getByRole("button", { name: "Swap dare 1" })).toBeFocused();
  const before = await cards.first().textContent();
  await guest.getByRole("button", { name: "Swap dare 1" }).click();
  await expect(cards.first()).not.toHaveText(before ?? "");
  await guest.getByRole("button", { name: "Turn over the rest" }).dblclick();
  await expect(guest.getByRole("button", { name: "Open the booth" })).toBeFocused();
  const dares = await cards.allTextContents();
  expect(new Set([before, ...dares]).size).toBe(5);

  // The phone's own Back button leads out of the cards and out of the booth, never off the party.
  await guest.getByRole("button", { name: "Open the booth" }).click();
  await expect(guest.getByText(dares[0] ?? "")).toBeVisible();
  await expect(guest.getByRole("button", { name: /^Group/ })).toHaveCount(0);
  await guest.getByRole("button", { name: "Slide to shoot" }).click();
  await guest.getByRole("button", { name: "Keep this one" }).click({ timeout: 45_000 });
  await expect(guest.getByText(dares[1] ?? "")).toBeVisible();
  await guest.getByRole("button", { name: "Another dare" }).click();
  await expect(guest.getByText(dares[1] ?? "")).toHaveCount(0);
  await guest.goBack();
  await guest.getByRole("dialog").getByRole("button", { name: /Leave/ }).click();
  await expect(guest.getByRole("heading", { name: "Take a strip for Mia" })).toBeVisible();
  await guest.getByRole("button", { name: "Draw dares" }).click();
  await guest.goBack();
  await expect(guest.getByRole("heading", { name: "Take a strip for Mia" })).toBeVisible();
});
