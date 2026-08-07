# Open-source research — paths Yahoo won’t take

Challenge brief: find **portable** building blocks most church/casual fantasy apps never evaluate, then own the implementation (Solid Systems: no lock-in).

## Evaluated

### Fantasy analytics (high value — shipped)
- **[leeger](https://github.com/joeyagreco/leeger)** (Python): luck, SOS, multi-platform league stats.  
  **We did:** pure TS port of the *ideas* (Pythagorean W, schedule strength, all-play) in `src/lib/fantasy/insights.ts` → UI **League IQ**.
- **ffwrapped / LeaguePulse** patterns: season storytelling.  
  **We did:** headline cards on League IQ + home Elo/luck strip.

### Real sports data without a paid key (shipped for MLB)
- **MLB Stats API** `statsapi.mlb.com` — free, no key; used by community tools (MLB-StatsAPI wrappers).  
  **We did:** `src/lib/fantasy/mlb-live.ts` + scoreboard slate. Soft-fails offline.
- **pybaseball / nflverse / sportsdataverse** — gold for research pipelines; heavy for a browser demo.  
  **Future:** nightly job → static JSON in repo, still own the cache.

### Turn-based multiplayer engines (pattern only)
- **[boardgame.io](https://github.com/boardgameio/boardgame.io)** — moves, stages, multiplayer, bots.  
  **We did not** adopt the runtime (extra server model).  
  **We kept:** pure “move” functions for draft picks and lineup swaps — same spirit, lighter.
- **PartyKit + Yjs / Liveblocks sync** — true multi-device fellowship chat & draft room.  
  **Future:** when John + Chad need same league state, not per-browser Zustand. Prefer open PartyKit/Yjs over closed Liveblocks for own-the-stack.

### Lineup optimizers
- **pydfs-lineup-optimizer / fantasy-ga** — ILP / genetic DFS solvers.  
  **We did:** greedy coach + **manual** start/sit (position-eligible swaps). Full ILP is overkill for 12-slot H2H until money/DFS enters (it won’t for LBC).

### Platform clones to avoid as core
- Yahoo/ESPN/Sleeper OAuth as the source of truth → lock-in.  
  Optional *import* later; **Beacon League state stays ours**.

## Ranking for Lighthouse (next bets)

1. **PartyKit room** — shipped foundation (`party/server.ts` + Draft room UI). Deploy host + set `VITE_PARTYKIT_HOST` for production multi-phone.
2. CFB live player box scores — still no free Sleeper-style feed; we ship ESPN slate + projection scoring meanwhile (`espn-football.ts`).
3. **leeger-style season graph export** — SVG/PNG “Wrapped” for fellowship hall screens.
4. boardgame.io only if we add multi-table draft lobby complexity.

Shipped for 2026 prep: undrafted Week 1, calendar auto-lock, PPR, Sleeper NFL scoring, ESPN football slate, CFB projections, Ready checklist + Week 1 strip, snake draft board, pass-the-phone + PartyKit room, league JSON handoff — see `docs/SEASON-2026.md`.

## Principles
- Prefer **algorithms we can reimplement** over SaaS SDKs.  
- Prefer **public sports endpoints + cached snapshots** over scrapers in the browser.  
- Fellowship features (verse pins, watch RSVP) stay first-party — no third-party social graph.
