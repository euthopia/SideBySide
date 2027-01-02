import { expect, test } from "@playwright/test";
import { createInvitation, knockWithCode, openPhone } from "./booth.ts";

test("Secret Pose hides them from each other until the photos are opened", async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const { code } = await createInvitation(host.page, "Mia");
  await knockWithCode(guest.page, code, "Jay");
  await host.page.getByRole("button", { name: "Let in" }).click();

  await host.page.getByRole("button", { name: "Secret Pose" }).click();
  await expect(guest.page.getByText(/Secret Pose is on/)).toBeVisible();
  await host.page.getByRole("button", { name: "I’m ready" }).click();
  await guest.page.getByRole("button", { name: "I’m ready" }).click();
  await host.page.getByRole("button", { name: "Slide to start" }).click();
  await expect(host.page.getByText("Jay’s pose is a secret")).toBeVisible();
  await expect(guest.page.getByText("Mia’s pose is a secret")).toBeVisible();

  const second = guest.page.getByRole("button", { name: "Photo 2, still a secret" });
  await second.click({ timeout: 45_000 });
  await expect(guest.page.getByRole("button", { name: "Photo 2", exact: true })).toBeVisible();
  await expect(host.page.getByRole("button", { name: "Photo 2, still a secret" })).toBeVisible();
});
