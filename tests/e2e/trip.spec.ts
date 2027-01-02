import { expect, type Page, test } from "@playwright/test";

async function takePhoto(page: Page, button: string): Promise<void> {
  await page.getByRole("button", { name: button }).click();
  await page.getByRole("button", { name: "Slide to shoot" }).click();
  await page.getByRole("button", { name: "Keep this one" }).click({ timeout: 20_000 });
}

test("one pose in two places survives closing the page, and makes a postcard", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => request.method() !== "GET" && uploads.push(request.url()));
  await page.goto("/trip");
  await takePhoto(page, "Take the first photo");
  await page.getByLabel("Place 1").fill("Penang");
  await page.getByLabel("Place 1").blur();

  await page.reload();
  await expect(page.getByLabel("Place 1")).toHaveValue("Penang");
  await page.getByRole("button", { name: "Take the second photo" }).click();
  await expect(page.getByRole("img", { name: "Your first photo, to line up with" })).toBeVisible();
  await page.getByRole("button", { name: "Leave the booth" }).click();
  await takePhoto(page, "Take the second photo");
  await page.getByLabel("Place 2").fill("Ipoh");

  await page.getByRole("button", { name: "Print what you have" }).click();
  await page.getByRole("button", { name: "Print the strip" }).click();
  await expect(page.getByRole("button", { name: "Save strip" })).toBeEnabled({ timeout: 15_000 });
  await page.getByRole("radio", { name: "Postcard" }).check({ force: true });
  const save = page.getByRole("button", { name: "Save postcard" });
  await expect(save).toBeEnabled({ timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  expect(download.suggestedFilename()).toBe("side-by-side-postcard.jpg");
  expect(uploads).toEqual([]);

  // Starting again is the only thing that forgets them, and it asks.
  await page.getByRole("button", { name: "Make another" }).click();
  await page.getByRole("button", { name: "Start another" }).click();
  await expect(page.getByRole("button", { name: "Take the first photo" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Take the first photo" })).toBeVisible();
});

test("a wardrobe link brings Pip and Fig’s looks to another browser", async ({ browser, page }) => {
  await page.goto("/wardrobe#looks=3.berry.sailor.studio.campus.berry.sailor");
  await expect(page.getByText("Welcome back. Everything you’d earned is here.")).toBeVisible();
  await expect(page).toHaveURL(/\/wardrobe$/);
  await expect(page.getByRole("button", { name: "Pip, in the strawberry dress" })).toBeVisible();

  const other = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const elsewhere = await other.newPage();
  await elsewhere.goto("/wardrobe#looks=3.berry.sailor.studio.campus.berry.sailor");
  await elsewhere.getByRole("button", { name: "Copy my wardrobe link" }).click();
  const link = await elsewhere.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain("/wardrobe#looks=3.berry.sailor.");
});
