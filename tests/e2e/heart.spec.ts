import { expect, type Page, test } from "@playwright/test";
import { openPhone } from "./booth.ts";

async function takeHalf(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Slide to take my half" }).click();
  await expect(page.getByRole("button", { name: "Take it again" })).toBeVisible({
    timeout: 15_000,
  });
}

async function sendHeart(page: Page): Promise<string> {
  await page.goto("/heart");
  await takeHalf(page);
  await page.getByRole("switch", { name: /They can share/ }).click();
  await page.getByRole("button", { name: "Make the link" }).click();
  await page.getByRole("button", { name: "Copy link for them" }).click();
  return page.evaluate(() => navigator.clipboard.readText());
}

test("two people finish one heart at different times", async ({ browser }) => {
  const sender = await openPhone(browser);
  const addresses: string[] = [];
  sender.page.on("request", (request) => addresses.push(request.url()));
  const link = await sendHeart(sender.page);
  const secret = new URL(link).hash.split(".")[1] ?? "";
  expect(secret).toHaveLength(43);

  const recipient = await openPhone(browser);
  const fetched: string[] = [];
  recipient.page.on("request", (request) => {
    addresses.push(request.url());
    if (request.url().endsWith("/packet")) fetched.push(request.method());
  });
  await recipient.page.goto(link);
  await expect(
    recipient.page.getByRole("heading", { name: "Someone saved you half a heart" }),
  ).toBeVisible();
  expect(fetched).toEqual([]);
  await recipient.page.getByRole("button", { name: "See their half" }).click();
  await expect(recipient.page.getByAltText("Their half")).toBeVisible();

  const latecomer = await openPhone(browser);
  await latecomer.page.goto(link);
  await expect(latecomer.page.getByText("Someone has already accepted this").first()).toBeVisible();

  await recipient.page.reload();
  await takeHalf(recipient.page);
  await recipient.page.getByRole("button", { name: "Send it back" }).click();
  await expect(recipient.page.getByAltText("Your two halves, making one heart")).toBeVisible();

  // It can't be opened here again, so nothing throws it away before it has been saved.
  await recipient.page.goBack();
  await expect(recipient.page.getByText("You haven’t saved the picture")).toBeVisible();
  await recipient.page.getByRole("button", { name: "Stay" }).click();
  await Promise.all([
    recipient.page.waitForEvent("download"),
    recipient.page.getByRole("button", { name: "Save picture" }).click(),
  ]);

  // The page that sent it was open all this time, and notices when somebody looks at it again.
  await sender.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(sender.page.getByAltText("Your two halves, making one heart")).toBeVisible();
  await expect(sender.page.getByText("They’d rather keep this between you two.")).toBeVisible();
  const deleted = sender.page.waitForResponse(
    (response) => response.request().method() === "DELETE" && response.ok(),
  );
  await Promise.all([
    sender.page.waitForEvent("download"),
    sender.page.getByRole("button", { name: "Save picture" }).click(),
  ]);
  await deleted;
  await sender.page.reload();
  await expect(sender.page.getByText("You’ve already saved this one").first()).toBeVisible();
  expect(addresses.filter((address) => address.includes(secret))).toEqual([]);

  for (const phone of [sender, recipient, latecomer]) await phone.context.close();
});

test("a half-heart can be declined or taken back", async ({ browser }) => {
  const sender = await openPhone(browser);
  const recipient = await openPhone(browser);

  const declined = await sendHeart(sender.page);
  await recipient.page.goto(declined);
  await recipient.page.getByRole("button", { name: "No thanks" }).click();
  await expect(recipient.page).toHaveURL("/");

  const takenBack = await sendHeart(sender.page);
  await sender.page.getByRole("button", { name: "Take it back" }).click();
  await sender.page.getByRole("dialog").getByRole("button", { name: "Take it back" }).click();
  await expect(sender.page).toHaveURL("/");

  for (const link of [declined, takenBack]) {
    await recipient.page.goto(link);
    await expect(
      recipient.page.getByText("This half-heart isn’t here any more").first(),
    ).toBeVisible();
  }
  for (const phone of [sender, recipient]) await phone.context.close();
});
