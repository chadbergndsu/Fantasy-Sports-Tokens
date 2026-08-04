# Lighthouse Fantasy

Cartoon multi-sport fantasy football & baseball for **Lighthouse Baptist Church** (Dawsonville, GA) — **LBC Beacon League**.

Fellowship first. Guest/demo mode. **Not a money league.**

## Sports (Yahoo-style)

Sign up separately for each sport — own league, draft board (seeded demo), standings, and place icons:

| Sport | Demo code | Focus |
|-------|-----------|--------|
| **NFL** | `BEACON-NFL` | PPR football |
| **College Football** | `BEACON-CFB` | Saturday PPR |
| **MLB** | `BEACON-MLB` | H2H points baseball |

## Live draft · Beacon Tokens · Fellowship

- **Live draft:** Snake order, 30s clock, CPU auto-pick, pick archive. Start/restart from **Draft**.
- **Beacon Tokens:** Every team starts with **100** season tokens (not money/FAAB). Highest bid wins free agents.
- **Fellowship chat (per sport):** Messages, pin a Bible verse, RSVP to after-service watch party.

Persist key: `lighthouse-fantasy-v4`.

### Beat-Yahoo surfaces
- **Live scoreboard** with win probability + projected finals + auto refresh
- **Player research** (ownership, trend, start score, buzz)
- **Weekly awards** (high score, closest, blowout, bench boss)
- **League pulse** activity feed
- **Commissioner tools** (week, lineup lock, announcements)
- **Command-center** league home

Also included:

- **Start/sit coach** + apply optimal lineup (injury-aware)
- **Trades** between managers (demo accept completes swap)
- **Power ranks**, **team profiles**, **box scores**
- **Playoff / Lighthouse Cup cut** (top 6)
- **Weekly Bible story recaps**
- **Trophy hall**, **league charter**, **notifications**

## Place-based cartoon icons

Same manager face; **gear upgrades by standings place** (per sport):

1. 👑 Beacon Crown  
2. 🥈 Silver  
3. 🥉 Bronze  
4–6. 👕 Solid jersey  
7–9. 💪 Scrappy fighter  
10. 🏮 Lantern duty (friendly underdog)

## Stack

- React 19 + TypeScript + Vite
- TanStack Start / Router
- Tailwind CSS v4
- Zustand + persist (`lighthouse-fantasy-v4`)
- lucide-react + sonner

## Buddy test — MLB for John

**Public (share this):**  
https://lighthouse-fantasy.vercel.app/play/mlb

```bash
npm run dev
# Local:  http://localhost:8080/play/mlb
# LAN:    http://<your-ip>:8080/play/mlb
```

1. Open `/play/mlb`  
2. Tap **I'm John — join MLB now** (code `BEACON-MLB` is automatic)  
3. Lands on **Live scores**

Full handoff notes: **FOR-JOHN.md**  
Deployed on Vercel (`framework: tanstack-start`). Production alias: `https://lighthouse-fantasy.vercel.app`

## Setup

```bash
npm install
npm run dev          # http://0.0.0.0:8080
npm run typecheck
npm run lint
npm run test
npm run build
```

`startup.sh` starts dev on **8080** if not already listening.

## Architecture

```
src/lib/fantasy/     types, seed sim, standings, rank icons, store
src/routes/          hub, settings, sport signup + standings/matchups/roster
src/components/      AppShell, RankAvatar, SportCard, UI
```

Demo scores are deterministic pseudo-sims for offline guest play. Reset anytime in **Settings**.

## Church brand

- Lighthouse Baptist Church  
- 329 Harmony Church Rd, Dawsonville, GA  

## Deploy

Static-friendly TanStack Start build → **Vercel** (see `vercel.json`). No env secrets required for demo.

## Quality checklist

- [x] README  
- [x] `.env.example` (no real secrets)  
- [x] `.gitignore`  
- [x] ESLint + Prettier  
- [x] TypeScript  
- [x] Core logic tests  
- [x] Guest-only (no secrets)  
- [x] Health: app boots on `/`  
- [x] HTTPS via platform deploy  
