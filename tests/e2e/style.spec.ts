import { expect, test } from "@playwright/test";
import { createInvitation, knockWithCode, openPhone, takeFourShots } from "./booth.ts";

test("a shared style opens that look, and the next booth starts with it", async ({ browser }) => {
  const host = await openPhone(browser);
  await host.page.goto("/style/silver-kiss/cherry-crush");
  await expect(
    host.page.getByText("Silver Kiss 05 on Cherry Crush", { exact: true }),
  ).toBeVisible();
  await host.page.getByRole("radio", { name: "Milk Tea 02" }).click({ force: true });
  await expect(host.page.getByRole("img", { name: /Milk Tea 02 on Cherry Crush/ })).toBeVisible();
  await host.page.getByRole("button", { name: "Use it with someone" }).click();
  await expect(host.page.getByText("Milk Tea 02 on Cherry Crush", { exact: true })).toBeVisible();

  const { code } = await createInvitation(host.page, "Mia");
  const guest = await openPhone(browser);
  await knockWithCode(guest.page, code, "Jay");
  await host.page.getByRole("button", { name: "Let in" }).click();
  await takeFourShots(host.page, guest.page);
  await host.page.getByRole("button", { name: "Choose a frame" }).click();
  await expect(guest.page.getByText(/On Milk Tea 02 film/)).toBeVisible();

  await host.page.getByRole("tab", { name: "Film" }).click();
  await host.page.getByRole("radio", { name: "Tokyo 2004" }).click({ force: true });
  await expect(guest.page.getByText(/On Tokyo 2004 film/)).toBeVisible();
  // Not forced: while photos are still travelling, the bar at the bottom can stand over this.
  await host.page.getByRole("radio", { name: "A little" }).click();
  await expect(guest.page.getByText(/On Tokyo 2004 film, just a little/)).toBeVisible();
  await expect(guest.page.getByRole("heading", { name: "Cherry Crush" })).toBeVisible();

  await host.page.getByRole("tab", { name: "Paper" }).click();
  await host.page.getByRole("radio", { name: /Comic Strip/ }).click({ force: true });
  await expect(guest.page.getByRole("heading", { name: "Comic Strip" })).toBeVisible();
});

test("changing a shared style changes its name, its address and what a refresh shows", async ({
  page,
}) => {
  await page.goto("/style/silver-kiss/midnight-flash");
  await expect(page.getByText("Silver Kiss 05 on Midnight Flash", { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: "Milk Tea 02" }).click({ force: true });
  await page.getByRole("radio", { name: "Sunday Morning" }).click({ force: true });
  await expect(page.getByText("Milk Tea 02 on Sunday Morning", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/style\/milk-tea\/sunday-morning$/);
  await page.reload();
  await expect(page.getByText("Milk Tea 02 on Sunday Morning", { exact: true })).toBeVisible();
});

test("a style survives a camera that isn’t there", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("No camera", "NotFoundError"));
  });
  await page.goto("/studio");
  await page.getByRole("radio", { name: "Silver Kiss 05" }).click({ force: true });
  await page.getByRole("radio", { name: "Midnight Flash" }).click({ force: true });
  await page.getByRole("button", { name: "Use it on this phone" }).click();
  await page.getByRole("link", { name: "Look at the films and papers" }).click();
  await expect(page.getByText("Silver Kiss 05 on Midnight Flash", { exact: true })).toBeVisible();

  // The same look goes along to another phone in the address of the one-phone booth.
  await page.goto("/solo");
  await page.getByRole("button", { name: "Continue on my phone" }).click();
  await page.getByRole("button", { name: "Copy the link instead" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).search).toBe("?film=silver-kiss&paper=midnight-flash");
});

test("a made-up style leads home", async ({ page }) => {
  await page.goto("/style/gold/gold");
  await expect(page.getByRole("heading", { name: "Two cities, one strip." })).toBeVisible();
});
