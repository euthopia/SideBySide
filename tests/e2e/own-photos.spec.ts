import { expect, type Page, test } from "@playwright/test";

/** A picture as a phone would have it, drawn by the browser. */
async function aPicture(page: Page, width: number, height: number, name: string) {
  const data = await page.evaluate(
    ([w, h]) => {
      const canvas = document.createElement("canvas");
      canvas.width = w ?? 1;
      canvas.height = h ?? 1;
      const pen = canvas.getContext("2d");
      if (pen) {
        pen.fillStyle = "#7799cc";
        pen.fillRect(0, 0, canvas.width, canvas.height);
      }
      return canvas.toDataURL("image/jpeg").split(",")[1] ?? "";
    },
    [width, height],
  );
  return { name, mimeType: "image/jpeg", buffer: Buffer.from(data, "base64") };
}

test("somebody makes a strip from photos they already have, and none leaves the phone", async ({
  page,
}) => {
  await page.goto("/solo");
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") sent.push(request.postData() ?? "");
  });
  await expect(page.getByRole("button", { name: "Add my own photos" })).toBeVisible();
  const files = page.getByTestId("own-photos");

  await files.setInputFiles({
    name: "a.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello"),
  });
  await expect(page.getByText("We couldn’t open that file as a picture.")).toBeVisible();

  const tall = await Promise.all(
    ["1.jpg", "2.jpg", "3.jpg"].map((name) => aPicture(page, 900, 1200, name)),
  );
  await files.setInputFiles(tall);
  await expect(page.getByRole("img", { name: "Photo 3, just taken" })).toBeVisible();
  await page.getByRole("button", { name: "Keep this one" }).click();
  await expect(page.getByText("4 of 4")).toBeVisible();
  await files.setInputFiles(await aPicture(page, 1200, 900, "4.jpg"));
  await expect(page.getByRole("heading", { name: "Your four photos" })).toBeVisible();

  // One of them makes way for another.
  await page.getByRole("button", { name: "Photo 2", exact: true }).click();
  await files.setInputFiles(await aPicture(page, 900, 1200, "5.jpg"));
  await page.getByRole("button", { name: "Use the new one" }).click();
  await page.getByRole("button", { name: "Choose a frame" }).click();
  await page.getByRole("button", { name: "Print the strip" }).click();
  await expect(page.getByRole("button", { name: "Save strip" })).toBeEnabled({ timeout: 15_000 });
  expect(sent.every((body) => body.length < 2_000)).toBe(true);
});

test("a phone whose camera stays shut can still make one", async ({ browser }) => {
  const context = await browser.newContext({ permissions: [] });
  const page = await context.newPage();
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("No", "NotAllowedError"));
  });
  await page.goto("/solo");
  await expect(page.getByRole("button", { name: "Use photos I already have" })).toBeVisible();
  const pictures = await Promise.all(
    ["1.jpg", "2.jpg", "3.jpg", "4.jpg", "5.jpg"].map((name) => aPicture(page, 1200, 900, name)),
  );
  await page.getByTestId("own-photos").setInputFiles(pictures);
  await expect(page.getByRole("button", { name: "Choose a frame" })).toBeEnabled();
  await expect(page.getByText("There was room for 4, so we used the first 4.")).toBeVisible();
});
