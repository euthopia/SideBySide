import { expect, test } from "@playwright/test";

test("the sample booth goes from the countdown to a strip without a camera", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("No camera", "NotFoundError"));
  });
  const sent: string[] = [];
  page.on("request", (request) => request.method() !== "GET" && sent.push(request.url()));

  await page.goto("/sample");
  await expect(page.getByText("Sample booth. Your camera is off.")).toBeVisible();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Choose a frame" }).click({ timeout: 45_000 });
  await page.getByRole("button", { name: "Print the strip" }).click();
  await expect(page.getByRole("button", { name: "Save strip" })).toBeEnabled({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Now one of you two?" })).toBeVisible();

  // Trying it out is nobody's first strip.
  await page.getByRole("link", { name: "Invite someone" }).click();
  await page.goto("/wardrobe");
  await expect(
    page.getByRole("button", { name: "Varsity jacket, after 1 picture" }),
  ).toBeDisabled();
  expect(sent).toEqual([]);
});
