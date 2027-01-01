import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

/** What a first visit downloads before anything appears, compressed. Raise it only on purpose. */
const LIMIT_KB = 100;
const SITE = ".cloudflare/output/v1/workers/default/assets";

const page = readFileSync(`${SITE}/index.html`, "utf8");
const files = [...page.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map(
  ([, path]) => path,
);
if (files.length === 0) throw new Error("Found no scripts in the built page");

const bytes = files.reduce((sum, path) => sum + gzipSync(readFileSync(SITE + path)).length, 0);
const size = Math.round(bytes / 1024);
console.log(`First visit: ${size} KB of code and styles, limit ${LIMIT_KB} KB`);
if (size > LIMIT_KB) process.exitCode = 1;
