/** How many of our own pages are behind this one. The browser only counts everybody's. */
let pagesBehind = 0;

export function noteNewPage(): void {
  pagesBehind += 1;
}

window.addEventListener("popstate", () => {
  pagesBehind = Math.max(pagesBehind - 1, 0);
});

/** Back to wherever they came from in the app, or to `otherwise` when this page was opened directly. */
export function goBack(otherwise: () => void): void {
  if (pagesBehind > 0) window.history.back();
  else otherwise();
}
