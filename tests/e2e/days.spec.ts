import { expect, type Page, test } from "@playwright/test";
import { openPhone } from "./booth.ts";

const DAY_MS = 86_400_000;
/** Every date the server takes halves for right now, so a strip's worth of days fits in one test. */
const OPEN_DAYS = [-2, -1, 0, 1].map((days) => {
  const date = new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);
  return new Date(`${date}T12:00:00`);
});

async function startDays(page: Page, name: string): Promise<string> {
  await page.goto("/days");
  await page.getByLabel("Your first name").fill(name);
  await page.getByRole("button", { name: "Start Day by Day" }).click();
  await page.getByRole("button", { name: "Copy link for them" }).click();
  return page.evaluate(() => navigator.clipboard.readText());
}

async function addHalf(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Take my half" }).click();
  await page.getByRole("button", { name: "Take my half" }).click();
  await page.getByRole("button", { name: /^Add it/ }).click({ timeout: 15_000 });
}

test("two people do four days and a strip prints", async ({ browser }) => {
  const mina = await openPhone(browser);
  const theo = await openPhone(browser);
  const addresses: string[] = [];
  for (const { page } of [mina, theo]) {
    page.on("request", (request) => addresses.push(request.url()));
  }

  const link = await startDays(mina.page, "Mina");
  await theo.page.goto(link);
  await expect(
    theo.page.getByRole("heading", { name: "Mina wants to take a photo a day with you" }),
  ).toBeVisible();
  await theo.page.getByLabel("Your first name").fill("Theo");
  await theo.page.getByRole("button", { name: "Join Mina" }).click();
  await expect(theo.page.getByText(/^Today, for you and Mina/)).toBeVisible();

  for (const [index, noon] of OPEN_DAYS.entries()) {
    for (const { page } of [mina, theo]) {
      await page.clock.setFixedTime(noon);
      await page.reload();
    }
    await addHalf(mina.page);
    await expect(mina.page.getByRole("heading", { name: "Yours is in" })).toBeVisible();

    await theo.page.reload();
    await expect(
      theo.page.getByText(/^Mina has taken theirs, and it’s waiting in the envelope/),
    ).toBeVisible();
    await addHalf(theo.page);
    await expect(theo.page.getByRole("heading", { name: "From Mina, for today" })).toBeVisible();
    await expect(theo.page.getByText(/together/)).toHaveCount(0);
    await theo.page.getByRole("button", { name: "Open it" }).click();
    await expect(theo.page.getByRole("heading", { name: "Done for today" })).toBeVisible();
    const total = index === 0 ? "1 day together" : `${index + 1} days together`;
    await expect(theo.page.getByText(`${total} so far`)).toBeVisible();
  }

  await theo.page.getByRole("button", { name: "Print it" }).click();
  await expect(theo.page.getByRole("heading", { name: "Four days, one strip" })).toBeVisible({
    timeout: 15_000,
  });
  const [strip] = await Promise.all([
    theo.page.waitForEvent("download"),
    theo.page.getByRole("button", { name: "Save strip" }).click(),
  ]);
  expect(strip.suggestedFilename()).toBe("side-by-side.jpg");

  await theo.page.getByRole("button", { name: "Leave the booth" }).click();
  await expect(theo.page.getByText("4 more days together and this prints.")).toBeVisible();
  await theo.page
    .getByRole("button", { name: /^\d+ \w+: / })
    .first()
    .click();
  await expect(theo.page.getByAltText(/The two of you on/)).toBeVisible();

  await theo.page.getByRole("button", { name: "Leave the booth" }).click();
  const sheet = theo.page.getByRole("button", { name: /^Put \w+ on one sheet$/ });
  // Four days around the turn of a month are not four days of one month.
  if (await sheet.isVisible()) {
    await sheet.click();
    await expect(theo.page.getByAltText(/^4 days of the two of you in/)).toBeVisible({
      timeout: 15_000,
    });
  }

  const secret = new URL(link).hash.split(".")[1] ?? "";
  expect(secret).toHaveLength(43);
  expect(addresses.filter((address) => address.includes(secret))).toEqual([]);
  for (const phone of [mina, theo]) await phone.context.close();
});

test("either person can end it for both, and a reminder goes to the calendar", async ({
  browser,
}) => {
  const mina = await openPhone(browser);
  const link = await startDays(mina.page, "Mina");

  await mina.page.getByRole("button", { name: "Settings" }).click();
  await mina.page.getByRole("button", { name: "Remind me every day" }).click();
  const [reminder] = await Promise.all([
    mina.page.waitForEvent("download"),
    mina.page.getByRole("button", { name: "Add to my calendar" }).click(),
  ]);
  expect(reminder.suggestedFilename()).toBe("day-by-day.ics");

  await mina.page.getByRole("button", { name: "End Day by Day" }).click();
  await mina.page.getByRole("button", { name: "End it", exact: true }).click();
  await expect(mina.page).toHaveURL("/");

  const theo = await openPhone(browser);
  await theo.page.goto(link);
  await expect(theo.page.getByText("This link doesn’t open anything").first()).toBeVisible();
  for (const phone of [mina, theo]) await phone.context.close();
});

test("one of them sets the next visit, and both count the same sleeps", async ({ browser }) => {
  const mina = await openPhone(browser);
  const link = await startDays(mina.page, "Mina");
  const theo = await openPhone(browser);
  await theo.page.goto(link);
  await theo.page.getByLabel("Your first name").fill("Theo");
  await theo.page.getByRole("button", { name: "Join Mina" }).click();
  await theo.page.getByRole("button", { name: "Add a date" }).click();

  // Counted by the calendar in Auckland, which may already be on tomorrow.
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Pacific/Auckland" }).format(
    Date.now() + 9 * 24 * 60 * 60 * 1000,
  );
  await theo.page.getByLabel("The day you meet").fill(day);
  await theo.page.getByLabel("Where").fill("Auckland");
  await theo.page.getByRole("option", { name: /Auckland/ }).click();
  await theo.page.getByRole("button", { name: "Save the date" }).click();
  await expect(theo.page.getByRole("heading", { name: "9 sleeps" })).toBeVisible();

  await mina.page.reload();
  await expect(mina.page.getByRole("heading", { name: "9 sleeps" })).toBeVisible();
  await expect(mina.page.getByText(/^Until Auckland/)).toBeVisible();
  await mina.page.getByRole("button", { name: "Change the date" }).click();
  await mina.page.getByRole("button", { name: "Clear it" }).click();
  await expect(mina.page.getByRole("button", { name: "Add a date" })).toBeVisible();
  for (const phone of [mina, theo]) await phone.context.close();
});
