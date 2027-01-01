import { ExternalLink } from "lucide-react";
import { Button, CopyButton } from "../../ui/index.ts";
import { detectInAppBrowser, externalBrowserUrl, IN_APP_BROWSER_NAMES } from "./in-app-browser.ts";
import styles from "./OpenInBrowserHelp.module.css";

interface OpenInBrowserHelpProps {
  /** The page to continue on. Pass an invitation link when this page only works on this device. */
  readonly url?: string;
}

/** Explains how to leave an app's built-in browser, which often can't use the camera. */
export function OpenInBrowserHelp({ url = window.location.href }: OpenInBrowserHelpProps) {
  const app = detectInAppBrowser(navigator.userAgent);
  const shortcut = app && externalBrowserUrl(url, app, navigator.userAgent);
  const appName = app ? IN_APP_BROWSER_NAMES[app] : "This app";

  return (
    <div className={styles.help}>
      <p>
        {appName} opened this page in its own small browser, which may not have access to the
        camera. Your phone’s regular browser does.
      </p>
      <ol>
        <li>Open the menu here. It is usually three dots or a share icon in a corner.</li>
        <li>Choose “Open in browser”, “Open in Safari” or “Open in Chrome”.</li>
      </ol>
      <p>If you can’t find it, copy the link and paste it into Safari or Chrome.</p>
      {shortcut && (
        <Button
          icon={<ExternalLink size={20} strokeWidth={1.5} aria-hidden />}
          onClick={() => window.location.assign(shortcut)}
        >
          Open in browser
        </Button>
      )}
      <CopyButton text={url} label="Copy link" variant={shortcut ? "secondary" : "primary"} />
    </div>
  );
}
