import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/invite",
  "/code",
  "/solo",
  "/privacy",
  "/report",
  "/heart",
  "/days",
  "/desk",
  "/continue",
  "/studio",
  "/sample",
  "/trip",
  "/party",
  "/wardrobe",
  "/style/milk-tea/ivory-classic",
  "/nowhere",
];
const SIZES = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
];

for (const path of PAGES) {
  test(`${path} is accessible, fits every screen and logs no errors`, async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
    page.on("pageerror", (error) => problems.push(error.message));

    await page.goto(path);
    await expect(page.getByRole("heading").first()).toBeVisible();
    for (const size of SIZES) {
      await page.setViewportSize(size);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `sideways scroll at ${size.width}px`).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    // Contrast is a fact about a page at rest, not about something still fading in.
    await expect
      .poll(() =>
        page.evaluate(() => document.getAnimations().every((a) => a.playState !== "running")),
      )
      .toBe(true);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test("two rooms meet on the home page, and pulling them apart prints another strip", async ({
  page,
}) => {
  await page.goto("/");
  const rooms = page.getByRole("img", { name: /^Two people in different rooms/ });
  const gap = () =>
    rooms.evaluate((front) => {
      // The print hangs at an angle, so this asks how far each half has moved from its place.
      const [left = 0, right = 0] = [...front.children].map(
        (half) => new DOMMatrix(getComputedStyle(half).transform).e,
      );
      return Math.round(right - left);
    });
  const strip = page.getByRole("link", { name: "Try the films and papers" });
  await expect.poll(gap, { timeout: 8_000 }).toBe(0);
  await expect(strip).toContainText("Original");

  const box = await rooms.boundingBox();
  if (!box) throw new Error("The rooms are not on the page");
  await page.mouse.move(box.x + box.width / 2, box.y + 200);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 160, box.y + 200, { steps: 5 });
  expect(await gap()).toBeGreaterThan(10);
  await page.mouse.up();
  await expect.poll(gap).toBe(0);
  await expect(strip).toContainText("Cherry Flash");
  await strip.click();
  await expect(page).toHaveURL(/\/studio$/);
});

test("back leads to where somebody came from, or home when they came from nowhere", async ({
  page,
}) => {
  await page.goto("/days");
  await page.getByRole("link", { name: "Have a code?" }).click();
  await page.getByLabel("Code from your host").fill("MINT");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page).toHaveURL(/\/days$/);

  await page.goto("/code");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page).toHaveURL("/");
});

test("an unknown invitation reveals nothing", async ({ page }) => {
  await page.goto("/join/not-a-real-invitation");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel("Your first name")).toHaveCount(0);
});

const MAIN_ACTIONS = {
  "/": "Invite someone",
  "/invite": "Create invitation",
  "/code": "Find the booth",
  "/solo": "Slide to shoot",
  "/heart": "Slide to take my half",
  "/trip": "Take the first photo",
  "/days": "Start Day by Day",
  "/party": "Make the sign",
} as const;
/** The smallest phone we support, a common iPhone with Safari's bars showing, and a phone on its side. */
const TIGHT_SCREENS = [
  { width: 320, height: 568 },
  { width: 390, height: 664 },
  { width: 844, height: 340 },
];

for (const [path, name] of Object.entries(MAIN_ACTIONS)) {
  test(`the main button of ${path} never needs scrolling to`, async ({ page }) => {
    for (const viewport of TIGHT_SCREENS) {
      await page.setViewportSize(viewport);
      await page.goto(path);
      const button = page
        .getByRole("button", { name, exact: true })
        .or(page.getByRole("link", { name, exact: true }));
      await expect(button.first()).toBeInViewport({ ratio: 1 });
    }
  });
}
