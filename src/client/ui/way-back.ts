import { useLayoutEffect, useRef } from "react";

/** How many of our own pages are behind this one. The browser only counts everybody's. */
let pagesBehind = 0;

export function noteNewPage(): void {
  pagesBehind += 1;
}

/** Back to wherever they came from in the app, or to `otherwise` when this page was opened directly. */
export function goBack(otherwise: () => void): void {
  if (pagesBehind > 0) window.history.back();
  else otherwise();
}

/*
 * Some pages have steps inside them that have no address. While one is open, an extra entry for the
 * same page stands in the history, and the Back button uses that up instead of leaving the page.
 */
const MARK = "side-by-side.step";
/** What Back does, innermost last. */
const steps: (() => void)[] = [];

const isMarked = (): boolean => window.history.state?.[MARK] === true;

function standIn(): void {
  if (isMarked()) return;
  window.history.pushState({ ...window.history.state, [MARK]: true }, "", window.location.href);
  noteNewPage();
}

let tidying: ReturnType<typeof setTimeout> | undefined;
/** Going back takes the browser a moment, and until then the entry still looks as if it stands. */
let isGoingBack = false;

/**
 * After whatever else is changing, and once for all of it: one step often closes as the next opens,
 * and several can close together, with a single entry between them.
 */
function tidyUp(): void {
  clearTimeout(tidying);
  tidying = setTimeout(() => {
    if (isGoingBack) return;
    if (steps.length > 0) {
      standIn();
    } else if (isMarked()) {
      isGoingBack = true;
      window.history.back();
    }
  });
}

window.addEventListener("popstate", () => {
  pagesBehind = Math.max(pagesBehind - 1, 0);
  if (isGoingBack) {
    isGoingBack = false;
    // Something may have opened while it was on its way.
    if (steps.length > 0) tidyUp();
    return;
  }
  // Ours to use up only when it went back, and not when it came forward onto one.
  if (isMarked()) return;
  const innermost = steps.at(-1);
  if (!innermost) return;
  innermost();
  tidyUp();
});

/** While active, the browser's Back button does this instead of leaving the page. */
export function useBackButton(active: boolean, onBack: () => void): void {
  const latest = useRef(onBack);
  useLayoutEffect(() => {
    latest.current = onBack;
  });
  // Before the step is painted, so there is no moment when Back would still leave the page.
  useLayoutEffect(() => {
    if (!active) return;
    const step = () => latest.current();
    steps.push(step);
    standIn();
    return () => {
      steps.splice(steps.indexOf(step), 1);
      tidyUp();
    };
  }, [active]);
}
