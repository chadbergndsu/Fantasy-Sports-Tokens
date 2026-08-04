/**
 * Score Home Run League weeks with real MLB Stats API data.
 * Competitive path: live HRs only (0 if error/unmapped). Explicit offline sim separate.
 */
import type { HrDerbyState, HrWeekResult } from "./hr-derby";
import {
  bothSidesReady,
  hrHitterPool,
  simPlayerHomeRuns,
  sumHrsForPicks,
  weekPicks,
} from "./hr-derby";
import {
  fetchHittersLiveIntel,
  scoringWindowForWeek,
  type MlbPlayerLiveIntel,
} from "./mlb-live";

export interface HrPlayerScoreDetail {
  seedId: string;
  hrs: number;
  games: number;
  injuryCode: string;
  injuryLabel: string;
  hrsYesterday: number;
  playedYesterday: boolean;
  teamGamesInWindow: number;
  source: "live" | "sim" | "unmapped" | "error" | "zero";
  note?: string;
}

export interface HrLiveScoreBundle {
  week: number;
  window: { start: string; end: string; yesterday: string };
  playerHrs: Record<string, number>;
  details: Record<string, HrPlayerScoreDetail>;
  chadTotal: number;
  johnTotal: number;
  source: "live" | "mixed" | "sim" | "partial";
  fetchedAt: string;
}

export type ScoreMode = "competitive" | "offline-sim";

export function buildLiveScoreBundle(
  state: HrDerbyState,
  week: number,
  intel: Record<string, MlbPlayerLiveIntel>,
  window: { start: string; end: string; yesterday: string },
  mode: ScoreMode = "competitive",
): HrLiveScoreBundle {
  const pool = new Map(hrHitterPool().map((p) => [p.id, p]));
  const chadPicks = weekPicks(state.sides.chad, week);
  const johnPicks = weekPicks(state.sides.john, week);
  const allIds = [...new Set([...chadPicks, ...johnPicks])];
  const playerHrs: Record<string, number> = {};
  const details: Record<string, HrPlayerScoreDetail> = {};
  let liveCount = 0;
  let simCount = 0;
  let zeroCount = 0;

  for (const id of allIds) {
    const p = pool.get(id);
    const live = intel[id];
    if (live && live.source === "live") {
      playerHrs[id] = live.hrsInWindow;
      details[id] = {
        seedId: id,
        hrs: live.hrsInWindow,
        games: live.gamesInWindow,
        injuryCode: live.injuryCode,
        injuryLabel: live.injuryLabel,
        hrsYesterday: live.hrsYesterday,
        playedYesterday: live.playedYesterday,
        teamGamesInWindow: live.teamGamesInWindow,
        source: "live",
        note: live.note,
      };
      liveCount += 1;
    } else if (mode === "offline-sim") {
      const hrs = simPlayerHomeRuns(id, week, p?.projection ?? 10);
      playerHrs[id] = hrs;
      details[id] = {
        seedId: id,
        hrs,
        games: 0,
        injuryCode: live?.injuryCode ?? "unknown",
        injuryLabel: live?.injuryLabel ?? "Offline sim",
        hrsYesterday: 0,
        playedYesterday: false,
        teamGamesInWindow: live?.teamGamesInWindow ?? 0,
        source: "sim",
        note: "Explicit offline simulation",
      };
      simCount += 1;
    } else {
      // Competitive: never invent HRs
      playerHrs[id] = 0;
      details[id] = {
        seedId: id,
        hrs: 0,
        games: 0,
        injuryCode: live?.injuryCode ?? "unknown",
        injuryLabel: live?.injuryLabel ?? "No live data",
        hrsYesterday: 0,
        playedYesterday: false,
        teamGamesInWindow: live?.teamGamesInWindow ?? 0,
        source: live?.source === "unmapped" ? "unmapped" : live?.source === "error" ? "error" : "zero",
        note:
          live?.note ??
          (live?.source === "unmapped"
            ? "No MLB id — scored 0 (competitive)"
            : "Live fetch failed — scored 0 (competitive)"),
      };
      zeroCount += 1;
    }
  }

  const chadTotal = sumHrsForPicks(chadPicks, playerHrs);
  const johnTotal = sumHrsForPicks(johnPicks, playerHrs);
  let source: HrLiveScoreBundle["source"];
  if (simCount > 0 && liveCount === 0) source = "sim";
  else if (simCount > 0) source = "mixed";
  else if (zeroCount > 0 && liveCount > 0) source = "partial";
  else if (zeroCount > 0 && liveCount === 0) source = "partial";
  else source = "live";

  return {
    week,
    window,
    playerHrs,
    details,
    chadTotal,
    johnTotal,
    source,
    fetchedAt: new Date().toISOString(),
  };
}

/** Recompute season series from all locked week results. */
export function recomputeHrSeason(state: HrDerbyState): HrDerbyState["season"] {
  let chadWins = 0;
  let johnWins = 0;
  let ties = 0;
  let chadHrs = 0;
  let johnHrs = 0;
  for (const r of Object.values(state.resultsByWeek)) {
    if (!r.locked) continue;
    chadHrs += r.chadTotal;
    johnHrs += r.johnTotal;
    if (r.chadTotal > r.johnTotal) chadWins += 1;
    else if (r.johnTotal > r.chadTotal) johnWins += 1;
    else ties += 1;
  }
  return { chadWins, johnWins, ties, chadHrs, johnHrs };
}

export async function fetchLiveHrScores(
  state: HrDerbyState,
  week: number,
  mode: ScoreMode = "competitive",
): Promise<HrLiveScoreBundle> {
  // Prefer window frozen at first lock for this week
  const frozen = state.resultsByWeek[week]?.window;
  const window = frozen ?? scoringWindowForWeek(week);
  const chadPicks = weekPicks(state.sides.chad, week);
  const johnPicks = weekPicks(state.sides.john, week);
  const allIds = [...new Set([...chadPicks, ...johnPicks])];
  const pool = new Map(hrHitterPool().map((p) => [p.id, p]));
  const players = allIds
    .map((id) => pool.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({ id: p.id, team: p.team }));
  const intel =
    mode === "offline-sim"
      ? ({} as Record<string, MlbPlayerLiveIntel>)
      : await fetchHittersLiveIntel(players, window);
  return buildLiveScoreBundle(state, week, intel, window, mode);
}

/** Apply a live bundle onto state (lock or refresh). Always recomputes season from locked weeks. */
export function applyLiveScoreToState(
  state: HrDerbyState,
  bundle: HrLiveScoreBundle,
  opts: { lock: boolean },
): HrDerbyState {
  const week = bundle.week;
  const existing = state.resultsByWeek[week];
  const wasLocked = Boolean(existing?.locked);
  // Freeze window on first write for this week
  const window = existing?.window ?? bundle.window;

  const result: HrWeekResult = {
    week,
    playerHrs: bundle.playerHrs,
    chadTotal: bundle.chadTotal,
    johnTotal: bundle.johnTotal,
    complete: opts.lock || wasLocked,
    locked: opts.lock || wasLocked,
    source: bundle.source,
    window,
    details: bundle.details,
    fetchedAt: bundle.fetchedAt,
  };

  const next: HrDerbyState = {
    ...state,
    resultsByWeek: { ...state.resultsByWeek, [week]: result },
  };
  // Only count locked weeks toward season
  if (result.locked) {
    next.season = recomputeHrSeason(next);
  }
  return next;
}

export async function lockWeekWithLiveData(
  state: HrDerbyState,
  week: number,
  mode: ScoreMode = "competitive",
): Promise<{ state: HrDerbyState; bundle: HrLiveScoreBundle } | { error: string }> {
  if (!bothSidesReady(state, week)) {
    return { error: "Both Chad and John need 3 picks" };
  }
  if (state.resultsByWeek[week]?.locked) {
    return { error: "Already locked — use refresh to update live HRs" };
  }
  const bundle = await fetchLiveHrScores(state, week, mode);
  return { state: applyLiveScoreToState(state, bundle, { lock: true }), bundle };
}

export async function refreshWeekLiveData(
  state: HrDerbyState,
  week: number,
  mode: ScoreMode = "competitive",
): Promise<{ state: HrDerbyState; bundle: HrLiveScoreBundle } | { error: string }> {
  const chad = weekPicks(state.sides.chad, week);
  const john = weekPicks(state.sides.john, week);
  if (chad.length + john.length === 0) return { error: "No picks to score" };
  if (!bothSidesReady(state, week) && !state.resultsByWeek[week]?.locked) {
    return { error: "Both sides need 3 picks to score" };
  }
  const bundle = await fetchLiveHrScores(state, week, mode);
  const lock = Boolean(state.resultsByWeek[week]?.locked);
  // Preview (unlocked) still writes result but keep unlocked unless already locked
  return {
    state: applyLiveScoreToState(state, bundle, { lock }),
    bundle,
  };
}
