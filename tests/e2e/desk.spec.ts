import { expect, type Page, test } from "@playwright/test";
import { createInvitation, knockWithCode, openPhone } from "./booth.ts";

const PASSWORD = "a-long-enough-test-password";

/** The preview server has no desk password, so these answer for it. The Worker has its own tests. */
async function withDesk(page: Page): Promise<void> {
  const off = new Set<string>();
  const board = () => ({ json: { off: [...off] } });
  await page.route("**/api/switches", (route) => route.fulfill(board()));
  await page.route("**/api/admin/**", (route) => {
    const request = route.request();
    if (request.headers().authorization !== `Bearer ${PASSWORD}`) {
      return route.fulfill({ status: 401, json: { error: "unauthorized" } });
    }
    if (request.method() === "PUT") {
      const name = new URL(request.url()).pathname.split("/").at(-1) ?? "";
      if (request.postDataJSON().on) off.delete(name);
      else off.add(name);
      return route.fulfill(board());
    }
    const day = "2027-01-02";
    return route.fulfill({
      json: {
        counts: [
          { day, name: "both_present", mode: "room", count: 20 },
          { day, name: "live_finished", mode: "room", count: 15 },
          { day, name: "share_sheet_opened", mode: "room", count: 3 },
        ],
        reports: [
          {
            id: 1,
            filedAt: 0,
            reason: "other",
            details: "It was unkind.",
            contact: "",
            invite: "",
          },
        ],
      },
    });
  });
}

test("the owner reads the numbers and turns an extra off", async ({ page }) => {
  await withDesk(page);
  await page.goto("/desk");
  await page.getByLabel("Password").fill("a guess");
  await page.getByRole("button", { name: "Open the desk" }).click();
  await expect(page.getByText("That isn’t the password.")).toBeVisible();

  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Open the desk" }).click();
  await expect(page.getByText("15 of 500 needed")).toBeVisible();
  await expect(page.getByText("75% (15 of 20), at least 60% needed")).toBeVisible();
  await expect(page.getByText("It was unkind.")).toBeVisible();

  const hearts = page.getByRole("switch", { name: "Finish My Heart" });
  await hearts.click();
  await expect(hearts).not.toBeChecked();

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A minute a day" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Never at once" })).toHaveCount(0);
  await page.goto("/heart");
  await expect(
    page.getByRole("heading", { name: "Finish My Heart is taking a break" }),
  ).toBeVisible();
});

test("someone who allows counting while they wait has their room counted", async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const { code } = await createInvitation(host.page, "Mia");
  await host.page.getByRole("button", { name: "Allow" }).click();
  await expect(host.page.getByText("May we count")).toHaveCount(0);

  await knockWithCode(guest.page, code, "Jay");
  const [counted] = await Promise.all([
    host.page.waitForResponse("**/steps"),
    host.page.getByRole("button", { name: "Let in" }).click(),
  ]);
  expect(counted.request().postDataJSON()).toEqual({ step: "both_present" });
  expect(counted.status()).toBe(202);
});
