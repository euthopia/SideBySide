export type InAppBrowser = "instagram" | "tiktok" | "kakaotalk" | "line" | "wechat" | "facebook";

/** Instagram comes before Facebook because its user agent can carry Facebook's markers too. */
const SIGNATURES: readonly (readonly [InAppBrowser, RegExp])[] = [
  ["instagram", /\bInstagram\b/i],
  ["tiktok", /\b(?:TikTok|musical_ly|trill|BytedanceWebview)/i],
  ["kakaotalk", /\bKAKAOTALK\b/i],
  ["line", /\bLine\/\d/],
  ["wechat", /\bMicroMessenger\b/i],
  ["facebook", /\b(?:FBAN|FBAV|FB_IAB|FBIOS)\b/],
];

export const IN_APP_BROWSER_NAMES: Readonly<Record<InAppBrowser, string>> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  kakaotalk: "KakaoTalk",
  line: "LINE",
  wechat: "WeChat",
  facebook: "Facebook",
};

/** Which app's built-in browser this is, or null for a regular browser. */
export function detectInAppBrowser(userAgent: string): InAppBrowser | null {
  return SIGNATURES.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? null;
}

const isAndroid = (userAgent: string) => /\bAndroid\b/.test(userAgent);

/**
 * An address that makes the app hand the page to the phone's own browser. Null when the app offers
 * no way out, and the person has to use its menu.
 */
export function externalBrowserUrl(
  pageUrl: string,
  app: InAppBrowser,
  userAgent: string,
): string | null {
  const page = new URL(pageUrl);

  if (app === "kakaotalk") {
    return `kakaotalk://web/openExternal?url=${encodeURIComponent(page.href)}`;
  }
  if (app === "line") {
    page.searchParams.set("openExternalBrowser", "1");
    return page.href;
  }
  if (app === "wechat" || !isAndroid(userAgent)) return null;

  const scheme = page.protocol.replace(":", "");
  const fallback = encodeURIComponent(page.href);
  return `intent://${page.host}${page.pathname}${page.search}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallback};end`;
}
