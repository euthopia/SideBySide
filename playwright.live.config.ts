import { defineConfig } from "@playwright/test";
import { environmentFromArgument } from "./environments.ts";

/** Checks that need a real site and a real network. Run by hand against one environment. */
const { domain } = environmentFromArgument(process.env.ENVIRONMENT);

export default defineConfig({
  testDir: "tests/live",
  timeout: 90_000,
  reporter: [["list"]],
  use: {
    baseURL: `https://${domain}`,
    channel: "chrome",
    viewport: { width: 390, height: 844 },
    launchOptions: {
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
    },
  },
});
