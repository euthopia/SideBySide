import { environmentFromArgument } from "../environments.ts";

/** Cloudflare builds and deploys after a push. This waits until the commit is what visitors get. */
const { domain } = environmentFromArgument(process.argv[2]);
const commit = process.argv[3];
const DEADLINE = Date.now() + 20 * 60_000;

async function liveCommit(): Promise<string | undefined> {
  const response = await fetch(`https://${domain}/api/health`);
  return ((await response.json()) as { commit?: string }).commit;
}

while ((await liveCommit().catch(() => undefined)) !== commit) {
  if (Date.now() > DEADLINE) throw new Error(`${domain} never started serving ${commit}`);
  await new Promise((resolve) => setTimeout(resolve, 15_000));
}
console.log(`${domain} is serving ${commit}`);
