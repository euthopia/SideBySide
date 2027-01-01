/** Asks the live site the few questions that matter right after a deploy. Creates nothing. */
const SITE = process.env.SMOKE_URL ?? "https://sidebyside.cognitivexr.app";
const ATTEMPTS = 6;
const PAUSE_MS = 5_000;

const checks: Record<string, () => Promise<boolean>> = {
  "the home page is served with its security policy": async () => {
    const response = await fetch(SITE);
    const policy = response.headers.get("content-security-policy") ?? "";
    return (
      response.ok &&
      policy.includes("default-src 'none'") &&
      (await response.text()).includes('id="root"')
    );
  },
  "the API answers, and says nothing about an unknown invitation": async () => {
    const response = await fetch(`${SITE}/api/invites/lookup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invite: "smoke-test" }),
    });
    const answer: unknown = await response.json();
    return response.ok && JSON.stringify(answer) === '{"status":"unavailable"}';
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

for (const [name, check] of Object.entries(checks)) {
  const passed = await eventually(check);
  console.log(`${passed ? "pass" : "FAIL"}  ${name}`);
  if (!passed) process.exitCode = 1;
}
