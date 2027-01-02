import { expect, test } from "@playwright/test";

test("the pose coach runs in the browser and sends nothing anywhere", async ({ page, baseURL }) => {
  const sent: string[] = [];
  const blocked: string[] = [];
  page.on("request", (request) => {
    const isOurs = request.url().startsWith(`${baseURL}/`) || request.url().startsWith("blob:");
    if (!isOurs || request.method() !== "GET") sent.push(request.url());
  });
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) blocked.push(message.text());
  });

  await page.goto("/solo");
  await page.getByRole("button", { name: "Booth settings" }).click();
  await page.getByRole("switch", { name: /Coach me/ }).click();
  await page.keyboard.press("Escape");
  // Chrome's pretend camera is a test pattern, so the right advice is that nobody is there.
  await expect(page.getByText("Bring your face into the picture")).toBeVisible({ timeout: 45_000 });
  expect(sent).toEqual([]);
  expect(blocked).toEqual([]);

  await page.getByRole("button", { name: "Booth settings" }).click();
  await page.getByRole("switch", { name: /Coach me/ }).click();
  await expect(page.getByText("Bring your face into the picture")).toBeHidden();
});
