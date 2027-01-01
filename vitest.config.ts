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
          include: ["src/client/**/*.test.{ts,tsx}"],
        },
      },
      {
        resolve,
        plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
        test: { name: "worker", include: ["src/worker/**/*.test.ts"] },
      },
    ],
  },
});
