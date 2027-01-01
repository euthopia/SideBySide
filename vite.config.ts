import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { RELEASE } from "./release.ts";

/** Only the production site belongs in search results. */
const hideFromSearch: Plugin = {
  name: "hide-from-search",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { name: "robots", content: "noindex" }, injectTo: "head" },
  ],
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), cloudflare(), mode !== "production" && hideFromSearch],
  define: {
    __RELEASE__: JSON.stringify(`${RELEASE.version} (${RELEASE.commit.slice(0, 7)})`),
  },
  resolve: { tsconfigPaths: true },
  build: {
    target: "es2022",
    rolldownOptions: {
      output: {
        // React rarely changes, so returning visitors keep it when a release replaces our own code.
        codeSplitting: {
          groups: [{ name: "react", test: /node_modules\/.*\/(react|react-dom|scheduler)\// }],
        },
      },
    },
  },
}));
