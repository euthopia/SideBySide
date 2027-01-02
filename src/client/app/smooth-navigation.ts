import { flushSync } from "react-dom";
import type { AroundNavHandler } from "wouter";

/** Rooms with a camera in them. They open from the seam instead of settling in from below. */
const BOOTHS = /^\/(booth|solo|heart$)/;

/**
 * Lets the browser blend the page being left into the one arriving. Browsers without view transitions,
 * and people who asked for less motion, simply arrive.
 */
export const smoothNavigation: AroundNavHandler = (navigate, to, options) => {
  const wantsStillness = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || wantsStillness || to === window.location.pathname) {
    navigate(to, options);
    return;
  }
  const page = document.documentElement;
  page.dataset.arriving = BOOTHS.test(to) ? "booth" : "page";
  const transition = document.startViewTransition(() => flushSync(() => navigate(to, options)));
  const settle = () => delete page.dataset.arriving;
  transition.finished.then(settle, settle);
};
