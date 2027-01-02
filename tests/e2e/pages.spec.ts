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
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test("the home page shows two rooms that meet, and plays again when asked", async ({ page }) => {
  await page.goto("/");
  const booth = page.getByRole("img", { name: /^A photobooth/ });
  const gap = () =>
    booth.evaluate((front) => {
      const [left, right] = [...front.querySelectorAll("img")].map((half) =>
        half.getBoundingClientRect(),
      );
      return Math.round(Math.abs((left?.top ?? 0) - (right?.top ?? 0)));
    });
  const again = page.getByRole("button", { name: "Play it again" });
  expect(await gap()).toBeGreaterThan(10);
  await expect.poll(gap, { timeout: 8_000 }).toBe(0);
  await again.click();
  expect(await gap()).toBeGreaterThan(10);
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
  "/solo": "Start",
  "/heart": "Take my half",
  "/days": "Start Day by Day",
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
