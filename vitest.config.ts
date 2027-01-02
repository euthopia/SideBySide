import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

const resolve = { tsconfigPaths: true };

export default defineConfig({
  test: {
    projects: [
      { resolve, test: { name: "shared", include: ["src/shared/**/*.test.ts"] } },
      {
        resolve,
        test: {
          name: "client",
          environment: "happy-dom",
          setupFiles: ["src/client/testing/offline.ts"],
          include: ["src/client/**/*.test.{ts,tsx}"],
        },
      },
      {
        resolve,
        plugins: [cloudflareTest({ config: true })],
        test: { name: "worker", include: ["src/worker/**/*.test.ts"] },
      },
    ],
  },
});
