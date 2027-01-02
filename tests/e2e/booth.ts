import { type Browser, type BrowserContext, expect, type Page } from "@playwright/test";

export interface Phone {
  readonly page: Page;
  readonly context: BrowserContext;
}

/** Each person gets a separate browser profile, as they would on separate phones. */
export async function openPhone(browser: Browser): Promise<Phone> {
  const context = await browser.newContext({
    permissions: ["camera", "clipboard-read", "clipboard-write"],
    acceptDownloads: true,
  });
  return { page: await context.newPage(), context };
}

export async function createInvitation(host: Page, name: string): Promise<{ code: string }> {
  await host.goto("/");
  await host.getByRole("link", { name: "Invite someone" }).click();
  await host.getByLabel("Your first name").fill(name);
  await host.getByRole("button", { name: "Create invitation" }).click();
  await expect(host.getByRole("heading", { name: "Invite your other half" })).toBeVisible();
  const code = await host.getByText(/^(Code )?[A-Z]{3,5} \d{4}$/).innerText();
  return { code: code.replace(/^Code\s+/, "") };
}

export async function knockWithCode(guest: Page, code: string, name: string): Promise<void> {
  await guest.goto("/code");
  await guest.getByLabel("Code from your host").fill(code.toLowerCase());
  await guest.getByRole("button", { name: "Find the booth" }).click();
  await guest.getByLabel("Your first name").fill(name);
  await guest.getByRole("button", { name: "Check my camera" }).click();
  await guest.getByRole("button", { name: "Ask to join" }).click();
}

/** The host lets the booth go on by itself. */
export async function takeFourInARow(host: Page, guest: Page): Promise<void> {
  for (const phone of [host, guest]) await expect(phone.getByTestId("grid")).toBeVisible();
  await host.getByRole("radio", { name: "Auto" }).click({ force: true });
  await expect(guest.getByText(/one after another/)).toBeVisible();
  await host.getByRole("button", { name: "I’m ready" }).click();
  await guest.getByRole("button", { name: "I’m ready" }).click();
  await host.getByRole("button", { name: "Slide to start" }).click();
  for (const phone of [host, guest]) {
    await expect(phone.getByRole("heading", { name: "How’s this one?" })).toBeVisible({
      timeout: 20_000,
    });
  }
  for (const phone of [host, guest]) {
    await expect(phone.getByRole("button", { name: "Choose a frame" })).toBeEnabled({
      timeout: 70_000,
    });
  }
}

export async function takeFourShots(host: Page, guest: Page): Promise<void> {
  await host.getByRole("button", { name: "I’m ready" }).click();
  await guest.getByRole("button", { name: "I’m ready" }).click();
  await host.getByRole("button", { name: "Slide to start" }).click();
  // Each of them looks at each photo, and the next one starts once both are ready again.
  for (let next = 2; next <= 4; next++) {
    for (const phone of [host, guest]) {
      await phone.getByRole("button", { name: "Keep this one" }).click({ timeout: 20_000 });
      await expect(phone.getByText(`${next} of 4`)).toBeVisible();
      await phone.getByRole("button", { name: "I’m ready" }).click();
    }
  }
  for (const phone of [host, guest]) {
    await expect(phone.getByRole("button", { name: "Choose a frame" })).toBeEnabled({
      timeout: 45_000,
    });
  }
}
