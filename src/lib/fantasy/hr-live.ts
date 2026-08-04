/**
 * Score Home Run League weeks with real MLB Stats API data.
 * Falls back to deterministic sim only when a player has no live mapping / fetch fails
 * and both sides still need a fair number.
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
  scoringWindowEndingYesterday,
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
  source: "live" | "sim" | "unmapped" | "error";
  note?: string;
}

export interface HrLiveScoreBundle {
  week: number;
  window: { start: string; end: string; yesterday: string };
  playerHrs: Record<string, number>;
  details: Record<string, HrPlayerScoreDetail>;
  chadTotal: number;
  johnTotal: number;
  source: "live" | "mixed" | "sim";
  fetchedAt: string;
}

export function buildLiveScoreBundle(
  state: HrDerbyState,
  week: number,
  intel: Record<string, MlbPlayerLiveIntel>,
  window: { start: string; end: string; yesterday: string },
): HrLiveScoreBundle {
  const pool = new Map(hrHitterPool().map((p) => [p.id, p]));
  const chadPicks = weekPicks(state.sides.chad, week);
  const johnPicks = weekPicks(state.sides.john, week);
  const allIds = [...new Set([...chadPicks, ...johnPicks])];
  const playerHrs: Record<string, number> = {};
  const details: Record<string, HrPlayerScoreDetail> = {};
  let liveCount = 0;
  let simCount = 0;

  for (const id of allIds) {
    const p = pool.get(id);
    const live = intel[id];
    if (live && live.source === "live") {
      // IL players still score only real HRs (usually 0)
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
    } else {
      const hrs = simPlayerHomeRuns(id, week, p?.projection ?? 10);
      playerHrs[id] = hrs;
      details[id] = {
        seedId: id,
        hrs,
        games: 0,
        injuryCode: live?.injuryCode ?? "unknown",
        injuryLabel: live?.injuryLabel ?? "Sim fallback",
        hrsYesterday: 0,
        playedYesterday: false,
        teamGamesInWindow: live?.teamGamesInWindow ?? 0,
        source: live?.source === "unmapped" ? "unmapped" : "sim",
        note: live?.note ?? "Used demo sim (live data unavailable)",
      };
      simCount += 1;
    }
  }

  const chadTotal = sumHrsForPicks(chadPicks, playerHrs);
  const johnTotal = sumHrsForPicks(johnPicks, playerHrs);
  const source: HrLiveScoreBundle["source"] =
    simCount === 0 ? "live" : liveCount === 0 ? "sim" : "mixed";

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

export async function fetchLiveHrScores(
  state: HrDerbyState,
  week: number,
): Promise<HrLiveScoreBundle> {
  const window = scoringWindowEndingYesterday();
  const chadPicks = weekPicks(state.sides.chad, week);
  const johnPicks = weekPicks(state.sides.john, week);
  const allIds = [...new Set([...chadPicks, ...johnPicks])];
  const pool = new Map(hrHitterPool().map((p) => [p.id, p]));
  const players = allIds
    .map((id) => pool.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({ id: p.id, team: p.team }));
  const intel = await fetchHittersLiveIntel(players, window);
  return buildLiveScoreBundle(state, week, intel, window);
}

/** Apply a live bundle onto state (lock or refresh). */
export function applyLiveScoreToState(
  state: HrDerbyState,
  bundle: HrLiveScoreBundle,
  opts: { lock: boolean },
): HrDerbyState {
  const week = bundle.week;
  const existing = state.resultsByWeek[week];
  const wasLocked = Boolean(existing?.locked);

  // Season accounting: only when newly locking
  let season = { ...state.season };
  if (opts.lock && !wasLocked) {
    season = {
      ...season,
      chadHrs: season.chadHrs + bundle.chadTotal,
      johnHrs: season.johnHrs + bundle.johnTotal,
      chadWins:
        season.chadWins + (bundle.chadTotal > bundle.johnTotal ? 1 : 0),
      johnWins:
        season.johnWins + (bundle.johnTotal > bundle.chadTotal ? 1 : 0),
      ties: season.ties + (bundle.chadTotal === bundle.johnTotal ? 1 : 0),
    };
  } else if (opts.lock && wasLocked && existing) {
    // re-lock refresh: replace season contrib for this week
    season = {
      ...season,
      chadHrs: season.chadHrs - existing.chadTotal + bundle.chadTotal,
      johnHrs: season.johnHrs - existing.johnTotal + bundle.johnTotal,
    };
    // wins not recomputed on refresh for simplicity
  }

  const result: HrWeekResult = {
    week,
    playerHrs: bundle.playerHrs,
    chadTotal: bundle.chadTotal,
    johnTotal: bundle.johnTotal,
    complete: opts.lock || wasLocked,
    locked: opts.lock || wasLocked,
    source: bundle.source,
    window: bundle.window,
    details: bundle.details,
    fetchedAt: bundle.fetchedAt,
  };

  return {
    ...state,
    resultsByWeek: { ...state.resultsByWeek, [week]: result },
    season,
  };
}

export async function lockWeekWithLiveData(
  state: HrDerbyState,
  week: number,
): Promise<{ state: HrDerbyState; bundle: HrLiveScoreBundle } | { error: string }> {
  if (!bothSidesReady(state, week)) {
    return { error: "Both Chad and John need 3 picks" };
  }
  if (state.resultsByWeek[week]?.locked) {
    return { error: "Already locked — use refresh to update live HRs" };
  }
  const bundle = await fetchLiveHrScores(state, week);
  return { state: applyLiveScoreToState(state, bundle, { lock: true }), bundle };
}

export async function refreshWeekLiveData(
  state: HrDerbyState,
  week: number,
): Promise<{ state: HrDerbyState; bundle: HrLiveScoreBundle } | { error: string }> {
  if (!bothSidesReady(state, week) && !state.resultsByWeek[week]) {
    return { error: "Need picks first" };
  }
  // Allow refresh even if only one side has picks for preview? Prefer both for fairness.
  const chad = weekPicks(state.sides.chad, week);
  const john = weekPicks(state.sides.john, week);
  if (chad.length + john.length === 0) return { error: "No picks to score" };
  const bundle = await fetchLiveHrScores(state, week);
  const lock = Boolean(state.resultsByWeek[week]?.locked);
  return { state: applyLiveScoreToState(state, bundle, { lock }), bundle };
}
