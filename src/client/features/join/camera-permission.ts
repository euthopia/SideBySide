/** Where each browser keeps the camera switch, in the words its own menus use. */
const IOS_CHROME =
  "Open the Settings app, scroll to Chrome and turn on Camera. Then come back and try again.";
const IOS_FIREFOX =
  "Open the Settings app, scroll to Firefox and turn on Camera. Then come back and try again.";
const IOS_SAFARI =
  "Press the button at the side of the address bar, open the website settings and set Camera to Allow. Then try again.";
const MAC_SAFARI =
  "In the menu bar, choose Safari, then Settings for This Website, and set Camera to Allow. Then try again.";
const FIREFOX =
  "Press the icon to the left of the address, clear the blocked camera permission, then try again.";
const CHROMIUM =
  "Press the icon to the left of the address, open Permissions and allow the camera. Then try again.";

export function cameraPermissionSteps(userAgent: string): string {
  if (/iPhone|iPad|iPod/.test(userAgent)) {
    if (/CriOS/.test(userAgent)) return IOS_CHROME;
    if (/FxiOS/.test(userAgent)) return IOS_FIREFOX;
    return IOS_SAFARI;
  }
  if (/Firefox/.test(userAgent)) return FIREFOX;
  if (/Macintosh.*Version\/.*Safari/.test(userAgent)) return MAC_SAFARI;
  return CHROMIUM;
}
