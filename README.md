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

Cameras need HTTPS or `localhost`. To try two phones, open a pull request and use its preview link.

## How it fits together

One Cloudflare Worker serves the web app and `/api/*`.

```
src/shared    Rules and words both sides agree on. No browser or Worker code.
  booth/        Seats, frames, pose prompts, cities
  room/         State, commands, the state machine and the wire protocol
src/worker    One Durable Object per room, short codes, the ledger
src/client
  booth/        contracts.ts: the seams every client module is built against
  camera/       getUserMedia, cropping, capture
  live/         Socket, clock, WebRTC, delivering photos
  solo/         The one-phone session
  strip/        Drawing strips, sheets and GIFs
  features/     Screens
  ui/, art/, styles/
```

Start with [CONTEXT.md](CONTEXT.md) for the vocabulary and [docs/adr](docs/adr) for the decisions.

To change how a session behaves: add a command in `src/shared/room/commands.ts`, its rule in
`src/shared/room/rules/`, a test, and then a screen.

## Shipping

| Event           | What runs                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------- |
| Pull request    | GitHub Actions: `pnpm check` and the two-browser tests. Cloudflare: a preview deployment      |
| Merge to `main` | Cloudflare Workers Builds: `pnpm check`, then deploy, then `pnpm smoke` against the live site |

A failing check stops the deploy. To undo a release, pick an earlier version under the Worker's
**Deployments** in the Cloudflare dashboard.

## Optional secrets

Set these on the `sidebyside` Worker. Everything works without them.

| Secret                              | Effect                                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` | Cloudflare Realtime TURN, for smooth video on networks that block direct connections. Without it those pairs see about one still a second, and photos go through the room |
| `ADMIN_TOKEN`                       | Opens `GET /api/admin/ledger`: daily funnel counts and reports                                                                                                            |

Reports only reach someone who reads the ledger. Name that person before inviting the public.

## Before a public launch

- Replace the home page photograph, which is a concept image (`src/client/assets/hero-*.webp`).
- Measure shutter timing and saving on real phones, above all iPhone Safari.
- Have privacy, age and reporting duties reviewed for each launch market.
