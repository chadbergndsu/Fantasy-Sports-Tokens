/**
 * LBC Beacon Home Run League
 * Chad vs John — each week pick 3 hitters; score = home runs they mash that week.
 * Demo sim is deterministic (no live feed required). Real MLB slate can still show on the board.
 */
import type { Player } from "./types";
import { allPlayers } from "./seed";

export type HrSideId = "chad" | "john";

export const HR_PICKS_PER_WEEK = 3;
export const HR_TOTAL_WEEKS = 12;
export const HR_START_WEEK = 1;

export interface HrSide {
  id: HrSideId;
  displayName: string;
  /** week → up to 3 hitter player ids */
  picksByWeek: Record<number, string[]>;
}

export interface HrWeekResult {
  week: number;
  /** HRs for every hitter who was picked by anyone (and extras for clarity) */
  playerHrs: Record<string, number>;
  chadTotal: number;
  johnTotal: number;
  complete: boolean;
  locked: boolean;
  /** live = Stats API; partial = live + zeros for gaps; sim = offline */
  source?: "live" | "mixed" | "sim" | "partial";
  window?: { start: string; end: string; yesterday: string };
  details?: Record<
    string,
    {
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
  >;
  fetchedAt?: string;
}

export interface HrDerbyState {
  /** Active viewer / picker */
  activeSide: HrSideId;
  currentWeek: number;
  totalWeeks: number;
  picksPerWeek: number;
  joined: boolean;
  sides: Record<HrSideId, HrSide>;
  resultsByWeek: Record<number, HrWeekResult>;
  season: {
    chadWins: number;
    johnWins: number;
    ties: number;
    chadHrs: number;
    johnHrs: number;
  };
}

export function createHrDerby(): HrDerbyState {
  return {
    activeSide: "chad",
    currentWeek: HR_START_WEEK,
    totalWeeks: HR_TOTAL_WEEKS,
    picksPerWeek: HR_PICKS_PER_WEEK,
    joined: false,
    sides: {
      chad: { id: "chad", displayName: "Chad", picksByWeek: {} },
      john: { id: "john", displayName: "John", picksByWeek: {} },
    },
    resultsByWeek: {},
    season: {
      chadWins: 0,
      johnWins: 0,
      ties: 0,
      chadHrs: 0,
      johnHrs: 0,
    },
  };
}

/** Hitters only — pitchers don't count for this league. */
export function hrHitterPool(): Player[] {
  return allPlayers("mlb")
    .filter((p) => !p.id.includes("-fill-"))
    .filter((p) => p.position !== "P")
    .sort((a, b) => b.projection - a.projection);
}

/** Deterministic weekly HR count from projection (0–4 typical). */
export function simPlayerHomeRuns(
  playerId: string,
  week: number,
  projection: number,
): number {
  let h = 2166136261;
  const s = `${playerId}-hr-w${week}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u = (h >>> 0) / 4294967295;
  // Expected HRs scale with fantasy projection (stars mash more)
  const expected = Math.max(0.15, (projection / 28) * 1.6);
  // Poisson-ish discrete via thresholds
  if (u < Math.exp(-expected)) return 0;
  if (u < Math.exp(-expected) + expected * Math.exp(-expected)) return 1;
  if (u < 0.72 + expected * 0.08) return 2;
  if (u < 0.9 + expected * 0.03) return 3;
  return 4;
}

export function weekPicks(side: HrSide, week: number): string[] {
  return side.picksByWeek[week] ?? [];
}

export function picksComplete(side: HrSide, week: number, n = HR_PICKS_PER_WEEK): boolean {
  return weekPicks(side, week).length === n;
}

export function bothSidesReady(state: HrDerbyState, week: number): boolean {
  return (
    picksComplete(state.sides.chad, week) && picksComplete(state.sides.john, week)
  );
}

export function sumHrsForPicks(
  picks: string[],
  playerHrs: Record<string, number>,
): number {
  return picks.reduce((s, id) => s + (playerHrs[id] ?? 0), 0);
}

export function setSidePicks(
  state: HrDerbyState,
  sideId: HrSideId,
  week: number,
  playerIds: string[],
): HrDerbyState {
  const result = state.resultsByWeek[week];
  if (result?.locked) return state;
  const unique = [...new Set(playerIds)].slice(0, HR_PICKS_PER_WEEK);
  // only hitters
  const pool = new Set(hrHitterPool().map((p) => p.id));
  const valid = unique.filter((id) => pool.has(id));
  return {
    ...state,
    sides: {
      ...state.sides,
      [sideId]: {
        ...state.sides[sideId],
        picksByWeek: {
          ...state.sides[sideId].picksByWeek,
          [week]: valid,
        },
      },
    },
  };
}

export function toggleHitterPick(
  state: HrDerbyState,
  sideId: HrSideId,
  week: number,
  playerId: string,
): HrDerbyState {
  const result = state.resultsByWeek[week];
  if (result?.locked) return state;
  const cur = weekPicks(state.sides[sideId], week);
  if (cur.includes(playerId)) {
    return setSidePicks(
      state,
      sideId,
      week,
      cur.filter((id) => id !== playerId),
    );
  }
  if (cur.length >= HR_PICKS_PER_WEEK) return state;
  return setSidePicks(state, sideId, week, [...cur, playerId]);
}

/** Lock week, roll HRs for all picked hitters, update season. */
export function lockAndScoreWeek(state: HrDerbyState, week: number): HrDerbyState {
  if (!bothSidesReady(state, week)) return state;
  const existing = state.resultsByWeek[week];
  if (existing?.locked) return state;

  const pool = new Map(hrHitterPool().map((p) => [p.id, p]));
  const chadPicks = weekPicks(state.sides.chad, week);
  const johnPicks = weekPicks(state.sides.john, week);
  const allIds = new Set([...chadPicks, ...johnPicks]);
  const playerHrs: Record<string, number> = {};
  for (const id of allIds) {
    const p = pool.get(id);
    playerHrs[id] = simPlayerHomeRuns(id, week, p?.projection ?? 10);
  }
  const chadTotal = sumHrsForPicks(chadPicks, playerHrs);
  const johnTotal = sumHrsForPicks(johnPicks, playerHrs);

  const season = { ...state.season };
  // If re-scoring same week was never locked, add once
  season.chadHrs += chadTotal;
  season.johnHrs += johnTotal;
  if (chadTotal > johnTotal) season.chadWins += 1;
  else if (johnTotal > chadTotal) season.johnWins += 1;
  else season.ties += 1;

  return {
    ...state,
    resultsByWeek: {
      ...state.resultsByWeek,
      [week]: {
        week,
        playerHrs,
        chadTotal,
        johnTotal,
        complete: true,
        locked: true,
      },
    },
    season,
  };
}

/**
 * Advance only when current week is locked (or not both-ready so user abandons).
 * Never auto sim-lock — competitive weeks must use lockHrWeekLive / offline sim explicitly.
 */
export function advanceHrWeek(state: HrDerbyState): HrDerbyState {
  if (state.currentWeek >= state.totalWeeks) return state;
  const week = state.currentWeek;
  const locked = Boolean(state.resultsByWeek[week]?.locked);
  const both = bothSidesReady(state, week);
  // Block advance if both ready but not locked — force explicit lock
  if (both && !locked) return state;
  return {
    ...state,
    currentWeek: Math.min(state.currentWeek + 1, state.totalWeeks),
  };
}

export function setHrCurrentWeek(state: HrDerbyState, week: number): HrDerbyState {
  const w = Math.max(1, Math.min(state.totalWeeks, Math.floor(week)));
  return { ...state, currentWeek: w };
}

export function joinHrDerby(
  state: HrDerbyState,
  side: HrSideId,
  displayName?: string,
): HrDerbyState {
  const name =
    (displayName?.trim() || (side === "chad" ? "Chad" : "John")) ||
    (side === "chad" ? "Chad" : "John");
  return {
    ...state,
    joined: true,
    activeSide: side,
    sides: {
      ...state.sides,
      [side]: { ...state.sides[side], displayName: name },
    },
  };
}

export function opponentSide(side: HrSideId): HrSideId {
  return side === "chad" ? "john" : "chad";
}

export function weekStatus(state: HrDerbyState, week: number): {
  chadReady: boolean;
  johnReady: boolean;
  locked: boolean;
  result: HrWeekResult | null;
} {
  return {
    chadReady: picksComplete(state.sides.chad, week),
    johnReady: picksComplete(state.sides.john, week),
    locked: Boolean(state.resultsByWeek[week]?.locked),
    result: state.resultsByWeek[week] ?? null,
  };
}
