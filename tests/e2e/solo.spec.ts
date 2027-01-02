import { expect, test } from "@playwright/test";

test("one phone makes a touched-up strip without uploading a photo", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(`${request.method()} ${request.url()}`);
  });

  await page.goto("/");
  await page.getByRole("link", { name: "Use one phone" }).click();
  const ownPicture = page.getByLabel("Your camera");
  const streamId = () =>
    ownPicture.evaluate((video: HTMLVideoElement) => (video.srcObject as MediaStream | null)?.id);
  const plain = await streamId();
  await page.getByRole("button", { name: "Touch up" }).click();
  await expect(page.getByRole("button", { name: "Touch-up: soft" })).toBeVisible();
  await expect.poll(streamId).not.toBe(plain);
  await page.getByRole("button", { name: /^Start/ }).click();
  await page.getByRole("button", { name: "Choose a frame" }).click({ timeout: 45_000 });
  await page.getByRole("button", { name: /Print|This looks good/ }).click();

  const save = page.getByRole("button", { name: "Save strip" });
  await expect(save).toBeEnabled({ timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(download.suggestedFilename()).toMatch(/\.jpe?g$/);
  await expect(page.getByText("Take one with someone far away").first()).toBeVisible();

  // The first finished picture earns the first look.
  await expect(page.getByText("New for Pip and Fig: Varsity jacket")).toBeVisible();
  await page.goto("/wardrobe");
  await page.getByRole("button", { name: "Varsity jacket", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pip, in the varsity jacket" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Strawberry dress, after 2 pictures" }),
  ).toBeDisabled();
  expect(uploads).toEqual([]);
});
