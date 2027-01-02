# Side by Side

The photobooth for people who are apart. Two people open a link, line up across a seam, and take four
photos on one countdown. One phone works too.

**Live:** https://sidebyside.cognitivexr.app

## Run it

```sh
pnpm install
pnpm dev         # app and Worker together, with local Durable Objects
pnpm check       # lint, types, unit and Worker tests, production build
pnpm test:e2e    # two Chrome profiles go through a whole session
```

Cameras need HTTPS or `localhost`. To try two phones, use the SIT site.

## How it fits together

One Cloudflare Worker serves the web app and `/api/*`.

```
src/shared    Rules and words both sides agree on. No browser or Worker code.
  booth/        Seats, frames, pose prompts, cities
  room/         State, commands, the state machine and the wire protocol
  heart/, days/, party/   What is said about things people finish apart
src/worker    One Durable Object for each room, heart, pair and party, short codes, the ledger
src/client
  booth/        contracts.ts: the seams every client module is built against
  camera/       getUserMedia, cropping, capture
  coach/        Reading a pose and giving one piece of advice, all on the phone
  live/         Socket, clock, WebRTC, delivering photos
  solo/         The one-phone session
  book/         A whole party as one PDF
  trip/         One pose in several places, kept in the browser
  sealed/       Locking photos and words with keys the server never has
  heart/, days/, party/   Photos sent sealed, for the screens
  strip/        Drawing strips, sheets and GIFs
  features/     Screens
  ui/, art/, styles/
```

Start with [CONTEXT.md](CONTEXT.md) for the vocabulary and [docs/adr](docs/adr) for the decisions.

To change how a session behaves: add a command in `src/shared/room/commands.ts`, its rule in
`src/shared/room/rules/`, a test, and then a screen.

## Environments

| Environment | Branch       | Address                                | For                             |
| ----------- | ------------ | -------------------------------------- | ------------------------------- |
| SIT         | `main`       | https://sidebyside-sit.cognitivexr.app | Every merge, straight away      |
| UAT         | `uat`        | https://sidebyside-uat.cognitivexr.app | Trying a release on real phones |
| Production  | `production` | https://sidebyside.cognitivexr.app     | Everyone                        |

`/api/health` on each says which version and commit it runs. They are defined in `environments.ts`.

## Shipping a release

1. Open a pull request into `main`. GitHub Actions runs `pnpm check` and the two-browser tests.
2. Raise `version` in `package.json` and describe it in `CHANGELOG.md`. The checks fail without notes.
3. Merge. Cloudflare deploys it to SIT.
4. Run the **Promote** workflow to `uat`, and try it on real phones.
5. Run **Promote** to `production`. When production serves it, the release is tagged `vX.Y.Z` and its
   notes are published under Releases.

Versions follow [semver](https://semver.org): the last number for fixes, the middle one for features.

## When something goes wrong

- **The new release fails its checks.** Nothing to do. The deploy puts the previous one back and fails.
- **It looks fine but is not.** Put the previous release back, in seconds: in the Cloudflare dashboard,
  open the Worker, then **Deployments**, then **Rollback**. Or, signed in with `pnpm exec cf auth login`:

  ```sh
  pnpm rollback production                 # the deployment before this one
  pnpm rollback production <version id>    # a particular one
  ```

- **Only one extra misbehaves.** Turn it off at `/desk`. New visitors stop seeing it within a minute, and
  live rooms, hearts and pairs that exist carry on. The booth itself has no switch.

- **Then fix the cause.** A rollback leaves the branch alone, so the next promotion would bring the
  problem back. Revert or fix it on `main` and promote as usual.

[ADR 5](docs/adr/0005-three-environments-one-commit.md) has the reasons and the limits.

## Optional secrets

Set these on each Worker that should have them. Everything works without them.

| Secret                              | Effect                                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` | Cloudflare Realtime TURN, for smooth video on networks that block direct connections. Without it those pairs see about one still a second, and photos go through the room |
| `ADMIN_TOKEN`                       | At least 20 characters, no spaces. The password to `/desk`: reports, the Gate 1 numbers, and a switch for each extra                                                      |

Reports only reach someone who opens the desk. Name that person before inviting the public.

Each environment has its own TURN key, named after its Worker. Cloudflare's first 1,000 GB a month are free,
then $0.05 per GB. After adding or replacing a key, run the **Check the video relay** workflow.

## Before a public launch

- Replace the home page photograph, which is a concept image (`src/client/assets/hero-*.webp`).
- Measure shutter timing and saving on real phones, above all iPhone Safari.
- Have privacy, age and reporting duties reviewed for each launch market.
