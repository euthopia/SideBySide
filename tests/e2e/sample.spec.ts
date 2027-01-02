import { expect, test } from "@playwright/test";

test("the sample booth goes from the countdown to a strip without a camera", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("No camera", "NotFoundError"));
  });
  const sent: string[] = [];
  page.on("request", (request) => request.method() !== "GET" && sent.push(request.url()));

  await page.goto("/sample");
  await expect(page.getByText("Sample booth, made-up person. Camera off.")).toBeVisible();
  await page.getByRole("radio", { name: "Auto" }).check({ force: true });
  await page.getByRole("button", { name: "Slide to start" }).click();
  await page.getByRole("button", { name: "Choose a frame" }).click({ timeout: 70_000 });
  await page.getByRole("radio", { name: "Stardust" }).click({ force: true });
  await page.getByRole("button", { name: "Print the strip" }).click();
  await expect(page.getByRole("button", { name: "Save strip" })).toBeEnabled({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Now one of you two?" })).toBeVisible();

  // Trying it out is nobody's first strip.
  await page.getByRole("link", { name: "Invite someone" }).click();
  // The paper chosen here is the one the real booth starts with.
  await expect(page.getByText(/on Stardust/)).toBeVisible();
  await page.goto("/wardrobe");
  await expect(
    page.getByRole("button", { name: "Varsity jacket, after 1 picture" }),
  ).toBeDisabled();
  expect(sent).toEqual([]);
});
