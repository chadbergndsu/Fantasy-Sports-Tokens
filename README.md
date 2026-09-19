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

## Family Pick League (simple weekly)

Pass-the-phone pool for Chad and family. Each week everyone picks **one NFL team** (to win) and **one skill player**. Team win = 10, tie = 5, plus the player’s weekly fantasy points.

- Lobby: `/play/family` · code `BEACON-FAM`
- Picks: `/family/picks` · Board: `/family/board`
- Add names, switch “I’m …”, lock when two or more are ready
- Demo slate (every team plays every week, no byes) + deterministic player points — no live feed required

## Live draft · Beacon Tokens · Fellowship

- **Live draft:** Snake order, 30s clock, CPU auto-pick, pick archive. Start/restart from **Draft**.
- **Beacon Tokens:** Every team starts with **100** season tokens (not money/FAAB). Highest bid wins free agents.
- **Fellowship chat (per sport):** Messages, pin a Bible verse, RSVP to after-service watch party.

Persist key: `lighthouse-fantasy-v4`.

### Beat-Yahoo surfaces
- **Live scoreboard** with win probability + projected finals + auto refresh
- **Manual lineup** start/sit (tap-to-swap) + optional optimize
- **League IQ** — luck, SOS, Elo, all-play (leeger-style)
- **Real MLB slate** via free Stats API (MLB sport)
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
- **3D digital twin** (`/twin`) — live Three.js mirror of HR towers + sport standings pads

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
- Zustand + persist (`lighthouse-fantasy-v10`)
- Three.js + React Three Fiber (Beacon digital twin)
- lucide-react + sonner

## Open-source DNA (not the usual clone stack)

Ideas Yahoo/ESPN ignore — ported as **portable TypeScript** we own:

| Inspiration | What we took | Where |
|-------------|--------------|--------|
| **[leeger](https://github.com/joeyagreco/leeger)** fantasy analytics | Pythagorean expected W, schedule luck, all-play matrix | **League IQ** `/insights` |
| Chess **Elo** (open algorithm) | Manager ladder on completed H2H | League IQ + home card |
| **MLB Stats API** (`statsapi.mlb.com`) — free, no key | Real game slate next to fantasy board | MLB **Live** scoreboard |
| **boardgame.io** patterns | Pure move functions for draft / lineup swaps (state machines without the full engine) | `draft-live`, roster swaps |
| Local-first (Zustand persist) | Church Wi‑Fi / guest demos work offline | Whole app |
| **Three.js / R3F** | 3D digital twin of Beacon League state | `/twin` · `src/lib/fantasy/twin.ts` |

Intentionally **not** bolted to Sleeper/Yahoo OAuth as the core — own the league data model; optional live sports feeds only enrich.

## Buddy test — Home Run League (Chad vs John)

**Public:** https://lighthouse-fantasy.vercel.app/play/mlb

1. Tap **I'm Chad** or **I'm John**  
2. **Pick 3 hitters** for the week  
3. When both have 3 → **Lock & score week**  
4. Most home runs wins · season tracks week wins + total HRs  

Code: `BEACON-HR` · Notes: **FOR-JOHN.md**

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
src/lib/fantasy/     types, seed sim, standings, twin model, store
src/routes/          hub, twin, settings, sport signup + standings/matchups/roster
src/components/      AppShell, RankAvatar, Twin canvas, SportCard, UI
```

Demo scores are deterministic pseudo-sims for offline guest play (Family Pick League included). Reset anytime in **Settings**.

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
