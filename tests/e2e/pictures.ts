import type { Page } from "@playwright/test";

/** A picture of one colour, drawn by the browser. Base64. */
export const drawnPicture = (page: Page, width: number, height: number): Promise<string> =>
  page.evaluate(
    ([w = 1, h = 1]) => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const pen = canvas.getContext("2d");
      if (pen) {
        pen.fillStyle = "#7799cc";
        pen.fillRect(0, 0, w, h);
      }
      return canvas.toDataURL("image/jpeg").split(",")[1] ?? "";
    },
    [width, height],
  );
