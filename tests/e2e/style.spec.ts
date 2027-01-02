import { expect, test } from "@playwright/test";
import { createInvitation, knockWithCode, openPhone, takeFourShots } from "./booth.ts";

test("a shared style opens that look, and the next booth starts with it", async ({ browser }) => {
  const host = await openPhone(browser);
  await host.page.goto("/style/silver-kiss/cherry-crush");
  await expect(
    host.page.getByRole("heading", { name: "Silver Kiss 05 on Cherry Crush" }),
  ).toBeVisible();
  await host.page.getByRole("radio", { name: "Milk Tea 02" }).click({ force: true });
  await expect(host.page.getByRole("img", { name: /Milk Tea 02 on Cherry Crush/ })).toBeVisible();
  await host.page.getByRole("button", { name: "Use it with someone" }).click();
  await expect(
    host.page.getByText("Your strip starts as Milk Tea 02 on Cherry Crush."),
  ).toBeVisible();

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
  await expect(guest.page.getByRole("heading", { name: "Cherry Crush" })).toBeVisible();
});

test("a made-up style leads home", async ({ page }) => {
  await page.goto("/style/gold/gold");
  await expect(page.getByRole("heading", { name: "Two cities, one strip." })).toBeVisible();
});
