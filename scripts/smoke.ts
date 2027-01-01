import type { Environment } from "../environments.ts";

const ATTEMPTS = 12;
const PAUSE_MS = 5_000;

type Check = (site: string, commit: string) => Promise<boolean>;

/** The few questions that matter right after a deploy. They create nothing. */
const CHECKS: Record<string, Check> = {
  "the commit just deployed is the one answering": async (site, commit) => {
    const response = await fetch(`${site}/api/health`);
    const answer = (await response.json()) as { commit?: string };
    return answer.commit === commit;
  },
  "the home page is served with its security policy": async (site) => {
    const response = await fetch(site);
    const policy = response.headers.get("content-security-policy") ?? "";
    return (
      response.ok &&
      policy.includes("default-src 'none'") &&
      (await response.text()).includes('id="root"')
    );
  },
  "the API answers, and says nothing about an unknown invitation": async (site) => {
    const response = await fetch(`${site}/api/invites/lookup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invite: "smoke-test" }),
    });
    return response.ok && (await response.text()) === '{"status":"unavailable"}';
  },
};

/** A new version takes a moment to reach every location, so one failure proves nothing. */
async function eventually(check: () => Promise<boolean>): Promise<boolean> {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    if (await check().catch(() => false)) return true;
    if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }
  return false;
}

export async function passesSmoke({ domain }: Environment, commit: string): Promise<boolean> {
  const site = process.env.SMOKE_URL ?? `https://${domain}`;
  for (const [name, check] of Object.entries(CHECKS)) {
    const passed = await eventually(() => check(site, commit));
    console.log(`${passed ? "pass" : "FAIL"}  ${name}`);
    if (!passed) return false;
  }
  return true;
}
