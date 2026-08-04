/**
 * Live MLB data via the public Stats API (statsapi.mlb.com) — no API key.
 * Used for: daily slate, real HR game logs, IL/status, team schedules.
 */
import { mlbIdForSeed } from "./mlb-ids";

const BASE = "https://statsapi.mlb.com/api/v1";

export interface MlbLiveGame {
  gamePk: number;
  status: string;
  abstractState: string;
  awayName: string;
  homeName: string;
  awayScore: number | null;
  homeScore: number | null;
  inning: string | null;
  startTime: string;
}

export interface MlbLiveSlate {
  date: string;
  games: MlbLiveGame[];
  source: "statsapi.mlb.com";
  fetchedAt: string;
}

export type MlbInjuryCode =
  | "active"
  | "il"
  | "restricted"
  | "minors"
  | "unknown";

export interface MlbPlayerLiveIntel {
  seedId: string;
  mlbId: number | null;
  fullName?: string;
  /** IL / active from team roster */
  injuryCode: MlbInjuryCode;
  injuryLabel: string;
  /** HRs in the scoring window (real game logs) */
  hrsInWindow: number;
  /** Games appeared in window */
  gamesInWindow: number;
  /** Yesterday's HRs (calendar yesterday) */
  hrsYesterday: number;
  playedYesterday: boolean;
  /** Team has a game scheduled in window (even if player sat) */
  teamGamesInWindow: number;
  /** Last game date in log (if any) */
  lastGameDate: string | null;
  source: "live" | "unmapped" | "error";
  note?: string;
}

/** Calendar date in local timezone as YYYY-MM-DD. */
export function isoDate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Add days using local calendar components (avoids UTC/local mismatch). */
export function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y!, m! - 1, d!);
  dt.setDate(dt.getDate() + delta);
  return isoDate(dt);
}

/** Rolling 7-day window ending yesterday (complete local days). */
export function scoringWindowEndingYesterday(now = new Date()): {
  start: string;
  end: string;
  yesterday: string;
} {
  const today = isoDate(now);
  const yesterday = addDaysIso(today, -1);
  const start = addDaysIso(yesterday, -6);
  return { start, end: yesterday, yesterday };
}

/**
 * Fixed weekly window for HR league week N.
 * Week 1 = most recent complete 7-day block ending yesterday at first lock time;
 * later weeks shift back by 7*(week-1) days so each week has a distinct range.
 * Once locked, callers should freeze the window on the week result.
 */
export function scoringWindowForWeek(
  week: number,
  now = new Date(),
): { start: string; end: string; yesterday: string } {
  const base = scoringWindowEndingYesterday(now);
  const shift = Math.max(0, week - 1) * 7;
  if (shift === 0) return base;
  return {
    start: addDaysIso(base.start, -shift),
    end: addDaysIso(base.end, -shift),
    yesterday: addDaysIso(base.yesterday, -shift),
  };
}

type MlbScheduleJson = {
  dates?: Array<{
    date: string;
    games?: Array<{
      gamePk: number;
      gameDate: string;
      status?: {
        detailedState?: string;
        abstractGameState?: string;
      };
      teams?: {
        away?: {
          team?: { name?: string; id?: number; abbreviation?: string };
          score?: number;
        };
        home?: {
          team?: { name?: string; id?: number; abbreviation?: string };
          score?: number;
        };
      };
      linescore?: {
        currentInningOrdinal?: string;
        inningState?: string;
      };
    }>;
  }>;
};

export function parseMlbSchedule(json: MlbScheduleJson, date: string): MlbLiveSlate {
  const day = json.dates?.find((d) => d.date === date) ?? json.dates?.[0];
  const games: MlbLiveGame[] = (day?.games ?? []).map((g) => {
    const inn = g.linescore
      ? `${g.linescore.inningState ?? ""} ${g.linescore.currentInningOrdinal ?? ""}`.trim()
      : null;
    return {
      gamePk: g.gamePk,
      status: g.status?.detailedState ?? "Unknown",
      abstractState: g.status?.abstractGameState ?? "Preview",
      awayName: g.teams?.away?.team?.name ?? "Away",
      homeName: g.teams?.home?.team?.name ?? "Home",
      awayScore: typeof g.teams?.away?.score === "number" ? g.teams.away.score : null,
      homeScore: typeof g.teams?.home?.score === "number" ? g.teams.home.score : null,
      inning: inn || null,
      startTime: g.gameDate,
    };
  });
  return {
    date: day?.date ?? date,
    games,
    source: "statsapi.mlb.com",
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchMlbLiveSlate(date = isoDate()): Promise<MlbLiveSlate> {
  const url = `${BASE}/schedule?sportId=1&date=${date}&hydrate=linescore,team`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`MLB Stats API ${res.status}`);
  const json = (await res.json()) as MlbScheduleJson;
  return parseMlbSchedule(json, date);
}

/** Seed team abbrev → MLB team id (2026). */
export const TEAM_ABBREV_TO_ID: Record<string, number> = {
  ATH: 133,
  PIT: 134,
  SD: 135,
  SEA: 136,
  SF: 137,
  STL: 138,
  TB: 139,
  TEX: 140,
  TOR: 141,
  MIN: 142,
  PHI: 143,
  ATL: 144,
  CWS: 145,
  MIA: 146,
  NYY: 147,
  MIL: 158,
  LAA: 108,
  AZ: 109,
  ARI: 109,
  BAL: 110,
  BOS: 111,
  CHC: 112,
  CIN: 113,
  CLE: 114,
  COL: 115,
  DET: 116,
  HOU: 117,
  KC: 118,
  LAD: 119,
  WSH: 120,
  WAS: 120,
  NYM: 121,
};

function classifyStatus(description: string | undefined, code: string | undefined): {
  code: MlbInjuryCode;
  label: string;
} {
  const d = (description ?? "").toLowerCase();
  const c = (code ?? "").toUpperCase();
  if (
    c.startsWith("D") ||
    c === "ILF" ||
    d.includes("injur") ||
    d.includes("rehab") ||
    d.includes("60-day") ||
    d.includes("15-day") ||
    d.includes("10-day") ||
    d.includes("7-day")
  ) {
    return { code: "il", label: description || code || "IL" };
  }
  if (d.includes("restricted") || c === "RST") {
    return { code: "restricted", label: description || "Restricted" };
  }
  if (d.includes("minors") || d.includes("reassigned") || c === "MIN") {
    return { code: "minors", label: description || "Minors" };
  }
  if (c === "A" || d === "active") {
    return { code: "active", label: "Active" };
  }
  return { code: "unknown", label: description || code || "Unknown" };
}

type GameLogSplit = {
  date?: string;
  stat?: { homeRuns?: number; gamesPlayed?: number };
};

export function sumHrsFromGameLog(
  splits: GameLogSplit[],
  start: string,
  end: string,
): { hrs: number; games: number; lastGameDate: string | null; hrsYesterday: number; playedYesterday: boolean; yesterday: string } {
  const yesterday = end; // window end is yesterday by convention when using scoringWindowEndingYesterday
  let hrs = 0;
  let games = 0;
  let lastGameDate: string | null = null;
  let hrsYesterday = 0;
  let playedYesterday = false;
  for (const s of splits) {
    const date = s.date;
    if (!date || date < start || date > end) continue;
    const hr = s.stat?.homeRuns ?? 0;
    hrs += hr;
    games += 1;
    if (!lastGameDate || date > lastGameDate) lastGameDate = date;
    if (date === yesterday) {
      hrsYesterday += hr; // doubleheaders sum
      playedYesterday = true;
    }
  }
  return { hrs, games, lastGameDate, hrsYesterday, playedYesterday, yesterday };
}

export async function fetchHittingGameLog(
  mlbId: number,
  season = new Date().getFullYear(),
): Promise<GameLogSplit[]> {
  const url = `${BASE}/people/${mlbId}/stats?stats=gameLog&group=hitting&season=${season}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`gameLog ${mlbId} ${res.status}`);
  const json = (await res.json()) as {
    stats?: Array<{ splits?: GameLogSplit[] }>;
  };
  return json.stats?.[0]?.splits ?? [];
}

/** Roster status for one team (includes IL codes). */
export async function fetchTeamRosterStatuses(
  teamId: number,
  season = new Date().getFullYear(),
): Promise<Map<number, { code: MlbInjuryCode; label: string }>> {
  const url = `${BASE}/teams/${teamId}/roster?rosterType=fullRoster&season=${season}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`roster ${teamId} ${res.status}`);
  const json = (await res.json()) as {
    roster?: Array<{
      person?: { id?: number };
      status?: { code?: string; description?: string };
    }>;
  };
  const map = new Map<number, { code: MlbInjuryCode; label: string }>();
  for (const e of json.roster ?? []) {
    const id = e.person?.id;
    if (!id) continue;
    map.set(id, classifyStatus(e.status?.description, e.status?.code));
  }
  return map;
}

/** How many games a team played (final/live) in [start, end]. */
export async function fetchTeamGamesInWindow(
  teamId: number,
  start: string,
  end: string,
): Promise<number> {
  const url = `${BASE}/schedule?sportId=1&teamId=${teamId}&startDate=${start}&endDate=${end}`;
  const res = await fetch(url);
  if (!res.ok) return 0;
  const json = (await res.json()) as MlbScheduleJson;
  let n = 0;
  for (const day of json.dates ?? []) {
    for (const g of day.games ?? []) {
      // Completed games only — mid-game "Live" is not a finished appearance
      if (g.status?.abstractGameState === "Final") n += 1;
    }
  }
  return n;
}

/**
 * Live intel for a seed hitter: HRs in window, yesterday, IL status, team schedule.
 * Falls back gracefully when unmapped or offline.
 */
export async function fetchPlayerLiveIntel(
  seedId: string,
  teamAbbrev: string,
  window: { start: string; end: string; yesterday: string },
  opts?: {
    statusByMlbId?: Map<number, { code: MlbInjuryCode; label: string }>;
    season?: number;
  },
): Promise<MlbPlayerLiveIntel> {
  const mlbId = mlbIdForSeed(seedId);
  if (!mlbId) {
    return {
      seedId,
      mlbId: null,
      injuryCode: "unknown",
      injuryLabel: "Unmapped",
      hrsInWindow: 0,
      gamesInWindow: 0,
      hrsYesterday: 0,
      playedYesterday: false,
      teamGamesInWindow: 0,
      lastGameDate: null,
      source: "unmapped",
      note: "No MLB person id for this seed player",
    };
  }
  try {
    const season = opts?.season ?? new Date().getFullYear();
    const tid = TEAM_ABBREV_TO_ID[teamAbbrev];
    const [splits, teamGames] = await Promise.all([
      fetchHittingGameLog(mlbId, season),
      tid
        ? fetchTeamGamesInWindow(tid, window.start, window.end)
        : Promise.resolve(0),
    ]);
    const summed = sumHrsFromGameLog(splits, window.start, window.end);
    // Prefer window.yesterday for yday label (may differ from end when frozen)
    let hrsYesterday = 0;
    let playedYesterday = false;
    for (const s of splits) {
      if (s.date === window.yesterday) {
        hrsYesterday += s.stat?.homeRuns ?? 0;
        playedYesterday = true;
      }
    }
    const status =
      opts?.statusByMlbId?.get(mlbId) ??
      ({ code: "unknown" as const, label: "Status unknown" });
    return {
      seedId,
      mlbId,
      injuryCode: status.code,
      injuryLabel: status.label,
      hrsInWindow: summed.hrs,
      gamesInWindow: summed.games,
      hrsYesterday,
      playedYesterday,
      teamGamesInWindow: teamGames,
      lastGameDate: summed.lastGameDate,
      source: "live",
      note:
        status.code === "il"
          ? `On list: ${status.label}`
          : summed.games === 0 && teamGames > 0
            ? "Team played; player did not appear"
            : teamGames === 0
              ? "Team off / no games in window"
              : undefined,
    };
  } catch (e) {
    return {
      seedId,
      mlbId,
      injuryCode: "unknown",
      injuryLabel: "Error",
      hrsInWindow: 0,
      gamesInWindow: 0,
      hrsYesterday: 0,
      playedYesterday: false,
      teamGamesInWindow: 0,
      lastGameDate: null,
      source: "error",
      note: e instanceof Error ? e.message : "fetch failed",
    };
  }
}

/**
 * Batch intel for many seed players. Loads roster statuses for involved teams once.
 */
export async function fetchHittersLiveIntel(
  players: Array<{ id: string; team: string }>,
  window = scoringWindowEndingYesterday(),
): Promise<Record<string, MlbPlayerLiveIntel>> {
  const season = new Date().getFullYear();
  const teamIds = new Set<number>();
  for (const p of players) {
    const tid = TEAM_ABBREV_TO_ID[p.team];
    if (tid) teamIds.add(tid);
  }
  const statusByMlbId = new Map<number, { code: MlbInjuryCode; label: string }>();
  await Promise.all(
    [...teamIds].map(async (tid) => {
      try {
        const m = await fetchTeamRosterStatuses(tid, season);
        for (const [id, st] of m) statusByMlbId.set(id, st);
      } catch {
        /* ignore team failures */
      }
    }),
  );

  // Cache team game counts once per team
  const teamGameCache = new Map<number, number>();
  await Promise.all(
    [...teamIds].map(async (tid) => {
      try {
        teamGameCache.set(tid, await fetchTeamGamesInWindow(tid, window.start, window.end));
      } catch {
        teamGameCache.set(tid, 0);
      }
    }),
  );

  const out: Record<string, MlbPlayerLiveIntel> = {};
  const queue = [...players];
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const p = queue.shift();
      if (!p) break;
      const mlbId = mlbIdForSeed(p.id);
      if (!mlbId) {
        out[p.id] = {
          seedId: p.id,
          mlbId: null,
          injuryCode: "unknown",
          injuryLabel: "Unmapped",
          hrsInWindow: 0,
          gamesInWindow: 0,
          hrsYesterday: 0,
          playedYesterday: false,
          teamGamesInWindow: teamGameCache.get(TEAM_ABBREV_TO_ID[p.team] ?? -1) ?? 0,
          lastGameDate: null,
          source: "unmapped",
          note: "No MLB person id for this seed player",
        };
        continue;
      }
      try {
        const splits = await fetchHittingGameLog(mlbId, season);
        const summed = sumHrsFromGameLog(splits, window.start, window.end);
        let hrsYesterday = 0;
        let playedYesterday = false;
        for (const s of splits) {
          if (s.date === window.yesterday) {
            hrsYesterday += s.stat?.homeRuns ?? 0;
            playedYesterday = true;
          }
        }
        const status =
          statusByMlbId.get(mlbId) ??
          ({ code: "unknown" as const, label: "Status unknown" });
        const teamGames =
          teamGameCache.get(TEAM_ABBREV_TO_ID[p.team] ?? -1) ?? 0;
        out[p.id] = {
          seedId: p.id,
          mlbId,
          injuryCode: status.code,
          injuryLabel: status.label,
          hrsInWindow: summed.hrs,
          gamesInWindow: summed.games,
          hrsYesterday,
          playedYesterday,
          teamGamesInWindow: teamGames,
          lastGameDate: summed.lastGameDate,
          source: "live",
          note:
            status.code === "il"
              ? `On list: ${status.label}`
              : summed.games === 0 && teamGames > 0
                ? "Team played; player did not appear"
                : teamGames === 0
                  ? "Team off / no games in window"
                  : undefined,
        };
      } catch (e) {
        out[p.id] = {
          seedId: p.id,
          mlbId,
          injuryCode: "unknown",
          injuryLabel: "Error",
          hrsInWindow: 0,
          gamesInWindow: 0,
          hrsYesterday: 0,
          playedYesterday: false,
          teamGamesInWindow: teamGameCache.get(TEAM_ABBREV_TO_ID[p.team] ?? -1) ?? 0,
          lastGameDate: null,
          source: "error",
          note: e instanceof Error ? e.message : "fetch failed",
        };
      }
    }
  });
  await Promise.all(workers);
  return out;
}
