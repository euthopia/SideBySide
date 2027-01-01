# 5. Three environments, one commit moving through them

A change runs in SIT, then UAT, then production. Each is a separate Worker with its own address,
Durable Objects, secrets and rate limits, so a test can never touch a real room.

| Environment | Branch       | Worker           |
| ----------- | ------------ | ---------------- |
| SIT         | `main`       | `sidebyside-sit` |
| UAT         | `uat`        | `sidebyside-uat` |
| Production  | `production` | `sidebyside`     |

- **Promotion moves a branch forward to the same commit.** It never merges. What was tested is what
  ships, and history stays one line.
- **Cloudflare deploys, GitHub decides.** Workers Builds deploys on a push. No Cloudflare token is
  stored in GitHub.
- **A deploy proves itself.** `scripts/deploy.ts` waits until the new commit answers and passes three
  checks. If not, it points traffic back at the previous version and fails the build.
- **A tag means it worked.** The release workflow tags only after production serves the commit.

## Limits

A rollback changes code, not data. Rooms live 24 hours, so a release that changes what a room stores
must still read the previous shape.

Cloudflare refuses to go back past a release that added a Durable Object class (tried on SIT: error
100402). So a new class ships alone first, in a release that changes nothing else people can see, and
the feature that uses it follows in the next one. Promote them one at a time with the workflow's
`commit` input. The feature can then be rolled back to the release before it.
