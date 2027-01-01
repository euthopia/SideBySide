import { execFileSync } from "node:child_process";

/** What visitors are being served: one version, or several during a gradual rollout. */
export type Deployment = readonly { readonly version_id: string; readonly percentage: number }[];

function cf(...args: string[]): string {
  return execFileSync("cf", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

/** Newest first. Empty for a Worker that has never been deployed. */
export function deploymentsOf(worker: string): Deployment[] {
  const answer = JSON.parse(cf("workers", "deployments", "list", "--worker", worker));
  const deployments: { versions: Deployment }[] = Array.isArray(answer)
    ? answer
    : answer.deployments;
  return deployments.map(({ versions }) => versions);
}

export function deployBuild(mode: string): void {
  execFileSync("cf", ["deploy", "--prebuilt", "--mode", mode], { stdio: "inherit" });
}

/** Instant: the version is already uploaded, only traffic moves. Rooms and their data stay. */
export function serve(worker: string, deployment: Deployment): void {
  const versions = deployment.map(({ version_id, percentage }) => ({ version_id, percentage }));
  cf(
    ...["workers", "deployments", "create", "--worker", worker],
    ...["--strategy", "percentage", "--versions", JSON.stringify(versions)],
  );
}
