/// <reference types="node" />
import { execFileSync } from "node:child_process";
import packageJson from "./package.json" with { type: "json" };

function currentCommit(): string {
  const fromCi = process.env.WORKERS_CI_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (fromCi) return fromCi;
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

/** What is being built: the version people talk about and the exact commit behind it. */
export const RELEASE = { version: packageJson.version, commit: currentCommit() } as const;
