# ADR 001 — Beacon League 3D digital twin

## Status
Accepted — 2026-08-07

## Context
Lighthouse Fantasy needed a must-have **3D digital twin**: a live visual mirror of league state (especially Chad vs John Home Run League) that guests can orbit on phone/desktop without a separate CAD/BIM stack.

## Decision
- Pure domain mapping in `src/lib/fantasy/twin.ts` (unit-tested, no WebGL).
- Render with **Three.js + React Three Fiber + drei** in `src/components/twin/*`.
- Route `/twin` with `ssr: false` + `ClientOnly` so WebGL never runs on the server.
- HR focus is default: Chad/John towers scale with season HRs; bombs = week HRs; lighthouse lamp = pulse.
- Classic sports (NFL/CFB/MLB) optionally show standings pads around the lighthouse.

## Consequences
- Adds ~three.js weight to the client bundle for `/twin` (lazy-loaded).
- Twin stays portable — no SaaS digital-twin lock-in; we own the scene + mapping.
- Future: PartyKit sync can feed the same `TwinSceneState` for multi-device fellowship hall screens.
