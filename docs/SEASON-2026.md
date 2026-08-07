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

1. Open https://lighthouse-fantasy.vercel.app → **Join with BEACON-NFL** (or Commish → Start 2026 season).
2. Settings → set display name for the commissioner phone / kiosk.
3. **Commissioner → Claim manager seat** for each person on draft night (one device per manager until multi-device sync ships).
4. **Draft** → Start live snake draft (30s clock, CPU fills empty seats).
5. After draft completes, phase → `regular`. Confirm Week 1 matchups.
6. Sunday kickoffs: lock lineups from Commissioner before 1 PM ET (demo honor system).

## Scoring

Full PPR — see `src/lib/fantasy/scoring.ts` and League charter.

**NFL live:** Scoreboard → **Score from Sleeper** pulls free public weekly box stats (`api.sleeper.app`) and applies **our** PPR rules. Preseason/empty 2026 weeks fall back to the prior season same week for practice.

Offline sim tick remains available for CFB / demos.

## Draft night (fellowship hall)

1. One shared phone or export/import JSON between phones (Commish → Phone handoff).
2. **Draft → Pass-the-phone seats** — tap your name when you're on the clock.
3. CPU auto-picks empty seats after the timer.

## What is ready vs next

**Ready now**
- Undrafted Week 1 seed (not mid-season fake standings)
- 2026 calendar + sync week
- PPR rule engine (box score → points)
- Sleeper weekly stats → PPR on NFL scoreboard
- Claim team seats, pass-the-phone draft, league export/import
- Start/reset season, mid-season demo toggle

**Next**
- PartyKit shared room (true simultaneous multi-phone)
- Optional auth for commissioner-only tools
- CFB live feed parity

## Mid-season demo

Commissioner → **Load mid-season demo** restores the old Week 4 sim for touring Live / League IQ without wiping the HR derby.

## Persist

App storage key `lighthouse-fantasy-v10`. Migrating from v9 resets NFL/CFB to 2026 preseason and keeps Home Run League + profile.
