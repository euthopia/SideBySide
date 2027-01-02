import { Component, type ReactNode } from "react";
import { Button, Screen } from "../ui/index.ts";

/** When this page last reloaded itself, kept where a reload can see it and another tab cannot. */
const RELOADED_AT = "side-by-side.reloaded-at";
/** Another failure this soon after is not about an old page. */
const ONCE_PER_MS = 60_000;

/** True when a file this page was built with is no longer there, which is what an update does. */
let isOutdated = false;
window.addEventListener("vite:preloadError", () => {
  isOutdated = true;
});

/** The newest page has files that exist. Nothing is lost, because whatever was here is gone already. */
function reloadOnce(): void {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < ONCE_PER_MS) return;
    sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  } catch {
    // With no way to know it was tried, trying could go on for ever.
    return;
  }
  window.location.reload();
}

interface ErrorBoundaryProps {
  readonly children: ReactNode;
}

/** The last resort when a screen can't be drawn or its code can't be downloaded. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { readonly failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    if (isOutdated) reloadOnce();
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Screen
        title="This page didn’t load"
        actions={
          <>
            <Button onClick={() => window.location.reload()}>Try again</Button>
            <Button variant="quiet" onClick={() => window.location.assign("/")}>
              Go to the start
            </Button>
          </>
        }
      >
        <p>
          Something went wrong on our side, or the connection dropped. If you were in a booth, it
          stays open for 24 hours and you can go back to it.
        </p>
      </Screen>
    );
  }
}
