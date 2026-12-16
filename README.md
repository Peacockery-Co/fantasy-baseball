# Peacockery Fantasy Baseball

A small Next.js app for the first slice of a fantasy baseball site: sync a league from ESPN Fantasy Baseball, then review standings, rosters, and the head-to-head scoreboard.

This version **only reads** from ESPN. Lineup changes and trade proposals are not sent. The ESPN client keeps that write path separate so it can be added later.

Peacockery is not affiliated with ESPN and does not use ESPN logos or other trademarked assets.

## Stack

- Next.js (App Router) and TypeScript
- Postgres with Prisma

## Setup

1. Start Postgres. With Docker:

   ```bash
   docker compose up -d
   ```

   Or create a database yourself and point `DATABASE_URL` at it. A local default that matches this repo is:

   ```text
   postgresql://fantasy:fantasy@localhost:5432/fantasy_baseball
   ```

2. Copy the environment file and set the values:

   ```bash
   cp .env.example .env
   ```

   | Variable | Purpose |
   | --- | --- |
   | `DATABASE_URL` | Postgres connection string Prisma uses. |
   | `CREDENTIALS_ENCRYPTION_KEY` | 32-byte key, base64 (or 64 hex characters). Generate with `openssl rand -base64 32`. Required only when you store `espn_s2` and `SWID` for a private league. |

3. Install, migrate, and optionally load the sample leagues:

   ```bash
   npm install
   npx prisma migrate dev
   npm run db:seed
   ```

   `npm run db:seed` loads two fictional leagues, Harbor League (head-to-head categories) and Pier Points (head-to-head points). The pages label them as sample data. They are not from ESPN.

4. Start the app:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Sync a league

ESPN does not offer a third-party sign-in. The home page lists teams. **Sync a league** at `/sync` asks for:

- **League ID** — the `leagueId` number in the ESPN URL (`fantasy.espn.com/baseball/league?leagueId=123456`).
- **Current season** — the baseball year open in ESPN, such as `2026`. The sync also stores every earlier season ESPN lists for that league. Seasons the current path no longer serves, typically before 2018, are read from `leagueHistory`. A later sync updates those seasons and keeps any year already saved.
- **`espn_s2` and `SWID`** — only for a private league. On a computer where you are signed in at espn.com, open the browser developer tools, then Application → Cookies (Chrome) or Storage → Cookies (Firefox), and copy those two cookie values. `SWID` includes curly braces. Do not enter your ESPN password.

Those cookies are a live ESPN session for the whole account, not a token scoped to one league. The app encrypts them with AES-256-GCM before saving them on each season of the league. They are not rendered back to the browser and they are not written to the application log. Do not commit real cookie values. Re-sync all seasons on the league page reuses the stored cookies and does not ask for them again. It refreshes every saved season and does not delete a season ESPN fails to return.

Public leagues sync with the league ID and season only.

## Manager sign-in

Managers do not use an ESPN password. A commissioner signs in at `/commissioner` with `COMMISSIONER_PASSWORD`, picks a team from the current season, and creates a one-time link for that manager's email. The link lasts 7 days. Opening it sets a session cookie for about 30 days and opens **My team**.

My team shows the newest stored season: record, category ranks from the last sync, the current matchup, and the roster. Public standings, the scoreboard, and the archive stay available without a session.

Pending trades are optional. On My team, a manager can paste their own `espn_s2` and `SWID`. The SWID must match an owner id stored for that team, which a re-sync writes after this version. Those cookies are encrypted on the manager, separate from the league sync cookies, and are used only to read `mPendingTransactions`. Proposals for other teams are dropped. The app still does not send, accept, or decline trades.

| Variable | Purpose |
| --- | --- |
| `COMMISSIONER_PASSWORD` | Unlocks the invite page. |
| `RESEND_API_KEY` and `INVITE_FROM` | Optional. When both are set, the link is emailed. The commissioner page still shows the link. |
| `APP_ORIGIN` | Optional public origin used in emailed links. |

`CREDENTIALS_ENCRYPTION_KEY` also signs the commissioner and manager session cookies.

The reader calls `https://lm-api-reads.fantasy.espn.com/apis/v3/games/flb/seasons/{season}/segments/0/leagues/{leagueId}` with views `mSettings`, `mTeam`, `mRoster`, `mStandings`, `mMatchupScore`, and `mBoxscore`. On the public leagues checked for this app, `mBoxscore` is what fills `scoreByStat` for every matchup; `mMatchupScore` alone returns winners and point totals without the category lines. If the combined response has no category lines, the client makes one follow-up `mBoxscore` read and merges it. Points leagues use `totalPoints` and `pointsByScoringPeriod`.

All of that HTTP access lives in `src/lib/espn/`. Parsing is separate from fetching. `src/lib/espn/writes.ts` only describes lineup and trade bodies and refuses to send them.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Parser tests use the JSON files in `src/lib/espn/fixtures/`. Those files are test fixtures shaped like the read API. The names and stats in them are synthetic, and each file says so in `_fixture`.

To parse one public league from the live API and print counts only (no cookies):

```bash
npx tsx scripts/probe-espn.ts 101 2026
```

## What is stored

For each synced league: name, season, scoring type, scoring categories, divisions, teams and owners, roster players (slot, position, pro team, season stat line), and matchups (winner, category wins or point totals, per-category scores, and daily points when ESPN sends them).

## Limits of the unofficial API

- There is no documented contract and no OAuth. ESPN can change fields, require different cookies, or return HTML instead of JSON without notice.
- `espn_s2` expires when the ESPN session ends. A private sync then fails until someone pastes a fresh pair. The cookies authorize the ESPN account, not one league.
- `scoreByStat` (the per-category matchup line) showed up on `mBoxscore`, not on `mMatchupScore` alone. Passing `scoringPeriodId` also dropped those lines in checks against a public 2026 league, so this app does not send that parameter.
- A follow-up read is one `mBoxscore` call for the league, not one call per matchup period. That was true for league 101 in 2026; another season could start returning only the requested period.
- Writes are a different host, `lm-api-writes.fantasy.espn.com`. Community captures describe `POST .../transactions/` for lineup moves (`ROSTER` / `FUTURE_ROSTER`), free agents, waivers, and trade proposals. This app does not call that host. The exact baseball body has not been verified here, and ESPN rejects unknown fields.
- Player news, waivers, the draft room, and live in-game updates are not part of this slice.
- Team images from ESPN are not shown.
