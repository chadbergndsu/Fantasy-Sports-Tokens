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
7. After draft → phase `regular`. Confirm Week 1 matchups.
8. Sunday kickoffs: lock lineups from Commissioner before 1 PM ET.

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

Offline sim tick remains available for CFB / demos.

## What is ready vs next

**Ready now**
- Undrafted Week 1 seed + 2026 calendar
- Season Ready checklist + manager roster sheet
- PPR + Sleeper weekly scoring
- Pass-the-phone draft + PartyKit room (when hosted)
- League JSON handoff + optional commish PIN
- Start/reset season, mid-season demo toggle

**Next**
- Deploy PartyKit host to production Vercel env
- CFB live feed parity
- Hardened auth if the league leaves guest-demo mode

## Mid-season demo

Commissioner → **Load mid-season demo** restores the old Week 4 sim for touring Live / League IQ without wiping the HR derby.

## Persist

App storage key `lighthouse-fantasy-v10`. Migrating from v9 resets NFL/CFB to 2026 preseason and keeps Home Run League + profile.
