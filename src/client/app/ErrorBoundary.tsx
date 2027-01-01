import { Component, type ReactNode } from "react";
import { Button, Screen } from "../ui/index.ts";

interface ErrorBoundaryProps {
  readonly children: ReactNode;
}

/** The last resort when a screen can't be drawn or its code can't be downloaded. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { readonly failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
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
