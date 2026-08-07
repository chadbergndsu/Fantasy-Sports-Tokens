/**
 * Live NFL enrichment via Sleeper public API (no key).
 * We own league state; Sleeper only supplies weekly box stats → our PPR rules.
 */
import type { League, Matchup, Team } from "./types";
import { sleeperIdForSeed } from "./nfl-ids";
import { scorePpr, type FootballStatLine } from "./scoring";
import { scoreTeamWeek } from "./logic";
import { NFL_2026 } from "./season";

const STATE_URL = "https://api.sleeper.app/v1/state/nfl";
const statsUrl = (season: string | number, week: number, seasonType: string) =>
  `https://api.sleeper.app/v1/stats/nfl/${seasonType}/${season}/${week}`;

export interface NflState {
  week: number;
  season: string;
  seasonType: string;
  displayWeek: number;
  seasonHasScores: boolean;
  fetchedAt: string;
  source: "sleeper";
}

export type SleeperStatRow = Record<string, number | undefined>;

export interface NflWeekStatsBundle {
  season: string;
  week: number;
  seasonType: string;
  /** sleeperId → raw row */
  bySleeperId: Record<string, SleeperStatRow>;
  fetchedAt: string;
  source: "sleeper" | "snapshot" | "empty";
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchNflState(): Promise<NflState | null> {
  const raw = await getJson<{
    week?: number;
    season?: string;
    season_type?: string;
    display_week?: number;
    season_has_scores?: boolean;
  }>(STATE_URL);
  if (!raw?.season) return null;
  return {
    week: Number(raw.week ?? 1),
    season: String(raw.season),
    seasonType: String(raw.season_type ?? "regular"),
    displayWeek: Number(raw.display_week ?? raw.week ?? 1),
    seasonHasScores: Boolean(raw.season_has_scores),
    fetchedAt: new Date().toISOString(),
    source: "sleeper",
  };
}

export async function fetchNflWeekStats(
  season: string | number,
  week: number,
  seasonType = "regular",
): Promise<NflWeekStatsBundle> {
  const raw = await getJson<Record<string, SleeperStatRow>>(
    statsUrl(season, week, seasonType),
  );
  if (!raw || typeof raw !== "object") {
    return {
      season: String(season),
      week,
      seasonType,
      bySleeperId: {},
      fetchedAt: new Date().toISOString(),
      source: "empty",
    };
  }
  return {
    season: String(season),
    week,
    seasonType,
    bySleeperId: raw,
    fetchedAt: new Date().toISOString(),
    source: "sleeper",
  };
}

/** Map Sleeper weekly row → our owned PPR stat line. */
export function sleeperRowToStatLine(row: SleeperStatRow): FootballStatLine {
  const fg0_39 =
    (row.fgm_0_19 ?? 0) + (row.fgm_20_29 ?? 0) + (row.fgm_30_39 ?? 0);
  const fg40_49 = row.fgm_40_49 ?? 0;
  const fg50Plus = row.fgm_50p ?? row.fgm_50_59 ?? row.fgm_60p ?? 0;
  return {
    passYds: row.pass_yd ?? 0,
    passTd: row.pass_td ?? 0,
    passInt: row.pass_int ?? 0,
    rushYds: row.rush_yd ?? 0,
    rushTd: row.rush_td ?? 0,
    receptions: row.rec ?? 0,
    recYds: row.rec_yd ?? 0,
    recTd: row.rec_td ?? 0,
    fumblesLost: row.fum_lost ?? 0,
    patMade: row.xpm ?? 0,
    fg0_39,
    fg40_49,
    fg50Plus,
    dstSack: row.sack ?? 0,
    dstInt: row.int ?? 0,
    dstFumbleRec: row.fum_rec ?? 0,
    dstTd: row.td ?? 0,
    dstSafety: row.safe ?? 0,
    dstPointsAllowed:
      row.pts_allow != null ? Number(row.pts_allow) : undefined,
  };
}

export function pointsFromSleeperRow(row: SleeperStatRow | undefined): number {
  if (!row) return 0;
  return scorePpr(sleeperRowToStatLine(row));
}

export function seedPlayerPoints(
  seedId: string,
  bundle: NflWeekStatsBundle,
): { points: number; sleeperId: string | null; mapped: boolean } {
  const sleeperId = sleeperIdForSeed(seedId);
  if (!sleeperId) return { points: 0, sleeperId: null, mapped: false };
  const row = bundle.bySleeperId[sleeperId];
  return {
    points: pointsFromSleeperRow(row),
    sleeperId,
    mapped: true,
  };
}

function scoreSide(
  team: Team,
  bundle: NflWeekStatsBundle,
): { points: number; playerPoints: Record<string, number> } {
  const playerPoints: Record<string, number> = {};
  const ptsMap = new Map<string, number>();
  for (const slot of team.roster) {
    if (!slot.playerId) continue;
    const { points } = seedPlayerPoints(slot.playerId, bundle);
    playerPoints[slot.playerId] = points;
    ptsMap.set(slot.playerId, points);
  }
  const starters = new Set(
    team.roster.filter((s) => s.slot !== "BN").map((s) => s.slot),
  );
  return {
    points: scoreTeamWeek(team, ptsMap, starters),
    playerPoints,
  };
}

export interface ApplyNflLiveResult {
  league: League;
  source: NflWeekStatsBundle["source"];
  season: string;
  week: number;
  seasonType: string;
  mappedPlayers: number;
  scoredPlayers: number;
  note?: string;
}

/**
 * Apply Sleeper weekly stats onto league matchups for `week` using our PPR.
 * Does not settle W/L unless `finalize` is true (left to advanceWeek / finalizeWeek).
 */
export function applyNflWeekStats(
  league: League,
  bundle: NflWeekStatsBundle,
  week: number,
  opts?: { markComplete?: boolean; liveProgress?: number },
): ApplyNflLiveResult {
  const teamsById = new Map(league.teams.map((t) => [t.id, t]));
  let mappedPlayers = 0;
  let scoredPlayers = 0;
  const seen = new Set<string>();

  for (const t of league.teams) {
    for (const s of t.roster) {
      if (!s.playerId || seen.has(s.playerId)) continue;
      seen.add(s.playerId);
      const r = seedPlayerPoints(s.playerId, bundle);
      if (r.mapped) mappedPlayers += 1;
      if (r.points > 0) scoredPlayers += 1;
    }
  }

  const matchups: Matchup[] = league.matchups.map((m) => {
    if (m.week !== week) return m;
    const home = teamsById.get(m.home.teamId);
    const away = teamsById.get(m.away.teamId);
    if (!home || !away) return m;
    const h = scoreSide(home, bundle);
    const a = scoreSide(away, bundle);
    const progress = opts?.liveProgress ?? (opts?.markComplete ? 100 : 85);
    return {
      ...m,
      complete: opts?.markComplete ?? false,
      settled: false,
      liveProgress: progress,
      gamesLive: opts?.markComplete ? 0 : 2,
      gamesTotal: 8,
      home: { ...m.home, points: h.points, playerPoints: h.playerPoints },
      away: { ...m.away, points: a.points, playerPoints: a.playerPoints },
    };
  });

  return {
    league: { ...league, matchups, currentWeek: week },
    source: bundle.source,
    season: bundle.season,
    week,
    seasonType: bundle.seasonType,
    mappedPlayers,
    scoredPlayers,
    note:
      bundle.source === "empty"
        ? "No Sleeper stats for that week yet — try prior season or wait for kickoff."
        : undefined,
  };
}

/**
 * Resolve best available week bundle: prefer requested season/type, then prior year regular.
 */
export async function resolveNflWeekStats(opts: {
  week: number;
  season?: string;
  seasonType?: string;
}): Promise<NflWeekStatsBundle> {
  const state = await fetchNflState();
  const season = opts.season ?? state?.season ?? String(NFL_2026.seasonYear);
  const seasonType =
    opts.seasonType ??
    (state?.seasonType === "pre" || state?.seasonType === "off"
      ? "regular"
      : (state?.seasonType ?? "regular"));

  let bundle = await fetchNflWeekStats(season, opts.week, seasonType);
  if (Object.keys(bundle.bySleeperId).length > 0) return bundle;

  // Prior season fallback for preseason / empty 2026 weeks (demo + practice scoring)
  const prior = String(Number(season) - 1);
  bundle = await fetchNflWeekStats(prior, opts.week, "regular");
  if (Object.keys(bundle.bySleeperId).length > 0) {
    return bundle;
  }
  return bundle;
}

/** Pure helper for tests — score one known row. */
export function debugScoreSleeperId(
  sleeperId: string,
  bundle: NflWeekStatsBundle,
): number {
  return pointsFromSleeperRow(bundle.bySleeperId[sleeperId]);
}
