/// <reference types="node" />
import { execFileSync } from "node:child_process";
import packageJson from "./package.json" with { type: "json" };

/** Git knows best. A build started by hand can report a branch name instead of a commit. */
function currentCommit(): string {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    return process.env.WORKERS_CI_COMMIT_SHA ?? process.env.GITHUB_SHA ?? "unknown";
  }
}

/** What is being built: the version people talk about and the exact commit behind it. */
export const RELEASE = { version: packageJson.version, commit: currentCommit() } as const;
