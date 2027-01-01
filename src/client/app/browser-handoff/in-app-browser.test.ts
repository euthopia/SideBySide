import { describe, expect, it } from "vitest";
import { detectInAppBrowser, externalBrowserUrl } from "./in-app-browser.ts";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) AppleWebKit/537.36 Chrome/142.0";
const PAGE = "https://booth.example/join/abc123";

describe("detectInAppBrowser", () => {
  it.each([
    [`${IPHONE} Mobile/15E148 Instagram 350.0.0.20.95 (iPhone16,1; iOS 19_1)`, "instagram"],
    [`${ANDROID} Instagram 350.0 Android [FBAN/EMA;FBAV/350.0]`, "instagram"],
    [`${IPHONE} Mobile/15E148 musical_ly_36.1.0 BytedanceWebview/d8a21c6`, "tiktok"],
    [`${ANDROID} trill_360105 TikTok 36.1.5`, "tiktok"],
    [`${IPHONE} Mobile/15E148 KAKAOTALK 25.9.0`, "kakaotalk"],
    [`${IPHONE} Safari Line/15.17.0`, "line"],
    [`${ANDROID} MicroMessenger/8.0.50 NetType/WIFI`, "wechat"],
    [`${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/480.0.0]`, "facebook"],
  ])("recognises %s", (userAgent, app) => {
    expect(detectInAppBrowser(userAgent)).toBe(app);
  });

  it.each([
    `${IPHONE} Version/19.1 Mobile/15E148 Safari/604.1`,
    "Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/142.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/142.0 Safari/537.36 Pipeline/2",
  ])("leaves regular browsers alone: %s", (userAgent) => {
    expect(detectInAppBrowser(userAgent)).toBeNull();
  });
});

describe("externalBrowserUrl", () => {
  it("uses KakaoTalk's own scheme on both platforms", () => {
    expect(externalBrowserUrl(PAGE, "kakaotalk", IPHONE)).toBe(
      "kakaotalk://web/openExternal?url=https%3A%2F%2Fbooth.example%2Fjoin%2Fabc123",
    );
  });

  it("adds LINE's external browser parameter", () => {
    expect(externalBrowserUrl(PAGE, "line", IPHONE)).toBe(`${PAGE}?openExternalBrowser=1`);
  });

  it("builds an Android intent that falls back to the page itself", () => {
    const url = externalBrowserUrl(PAGE, "instagram", ANDROID);
    expect(url).toMatch(/^intent:\/\/booth\.example\/join\/abc123#Intent;scheme=https;/);
    expect(url).toContain(`S.browser_fallback_url=${encodeURIComponent(PAGE)};end`);
  });

  it("has no shortcut out of iOS apps or WeChat", () => {
    expect(externalBrowserUrl(PAGE, "instagram", IPHONE)).toBeNull();
    expect(externalBrowserUrl(PAGE, "wechat", ANDROID)).toBeNull();
  });
});
