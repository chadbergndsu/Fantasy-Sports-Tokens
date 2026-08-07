# 2026 Beacon League season runbook

Fellowship NFL (and optional CFB) for Lighthouse Baptist Church — Dawsonville, GA.

## Dates

| Milestone | When |
|-----------|------|
| Draft night (NFL) | Sun Aug 30, 2026 · after service · fellowship hall |
| NFL Week 1 | Thu Sep 10, 2026 |
| CFB Week 1 | Sat Aug 29, 2026 |
| NFL regular season | 17 weeks · Lighthouse Cup from week 15 |

Invite codes: `BEACON-NFL` · `BEACON-CFB` · `BEACON-HR` (summer HR derby).

## Preseason checklist

1. Open app → **Join with BEACON-NFL** (or Commish → Start 2026 season).
2. **`/sport/nfl/ready`** — name all 10 managers; watch readiness %.
3. Settings → set your display name.
4. Optional: set a Commissioner PIN (device-local soft gate).
5. **Draft** → Join room `nfl-hall` if PartyKit host is configured; otherwise pass-the-phone seats.
6. Start live snake draft (30s clock, CPU fills empty seats).
7. After draft → phase `regular`. Confirm Week 1 matchups on Ready + Scoreboard.
8. Lineups auto-lock when the weekly calendar window hits (NFL Sun 1 PM ET demo; CFB Sat noon ET). Commish can still toggle manually.

## Multi-phone room (PartyKit)

```bash
npm run party:dev
# .env: VITE_PARTYKIT_HOST=127.0.0.1:1999
npm run party:deploy   # production host → set VITE_PARTYKIT_HOST on Vercel
```

Room ids look like `nfl-hall`. Host/join from the Draft page. Without a host, export/import JSON + pass-the-phone still work.

## Scoring

Full PPR — see `src/lib/fantasy/scoring.ts` and League charter.

**NFL live:** Scoreboard → **Score from Sleeper** pulls free public weekly box stats (`api.sleeper.app`) and applies **our** PPR rules. Preseason/empty 2026 weeks fall back to the prior season same week for practice.

**Football slate:** Scoreboard shows today’s NFL/CFB games from ESPN’s public scoreboard (no key; soft-fails offline). Enrichment only — fantasy points stay on our rules.

**CFB scoring:** No free CFB box-score API like Sleeper yet. Scoreboard → **Score projections** applies projection-based player points for the week; **Tick sim** still works for demos.

## What is ready vs next

**Ready now**
- Undrafted Week 1 seed + 2026 calendar + weekly auto-lock
- Season Ready checklist + Week 1 matchup strip after draft
- Snake draft board preview + pass-the-phone seats
- PPR + Sleeper weekly scoring (NFL) + CFB projection scoring
- ESPN public NFL/CFB slate on Scoreboard
- PartyKit room (when hosted) + league JSON handoff + optional commish PIN
- Start/reset season, mid-season demo toggle

**Next**
- Deploy PartyKit host to production Vercel env
- CFB live player feed if a free box-score API appears
- Hardened auth if the league leaves guest-demo mode

## Mid-season demo

Commissioner → **Load mid-season demo** restores the old Week 4 sim for touring Live / League IQ without wiping the HR derby.

## Persist

App storage key `lighthouse-fantasy-v10`. Migrating from v9 resets NFL/CFB to 2026 preseason and keeps Home Run League + profile.
