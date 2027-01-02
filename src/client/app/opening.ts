/** Long enough for the two halves of the heart to meet, counted from when the page began to load. */
const DRAWN_MS = 700;
const SEEN_KEY = "side-by-side.opened";

/**
 * Parts the cover that index.html shows while the app loads. The heart is drawn in full once per visit.
 * After that, the cover leaves as soon as there is something behind it.
 */
export function partTheOpening(): void {
  const cover = document.getElementById("opening");
  if (!cover) return;
  const wait = isFirstTime() ? Math.max(0, DRAWN_MS - performance.now()) : 0;
  setTimeout(() => {
    cover.dataset.open = "";
    // Reduced motion hides the cover, so no transition ever ends and the clock has to do it.
    setTimeout(() => cover.remove(), 1_000);
  }, wait);
}

function isFirstTime(): boolean {
  try {
    const isFirst = sessionStorage.getItem(SEEN_KEY) === null;
    sessionStorage.setItem(SEEN_KEY, "yes");
    return isFirst;
  } catch {
    return false;
  }
}
