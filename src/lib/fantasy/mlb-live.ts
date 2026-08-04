/**
 * Live MLB slate via the public MLB Stats API (statsapi.mlb.com).
 * No API key. Unofficial but widely used in open-source baseball tools
 * (MLB-StatsAPI / community wrappers). We only read schedule + linescore.
 *
 * Demo stays offline-first: this is an optional enrichment when the network works.
 */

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

function todayIsoDate(d = new Date()): string {
  // MLB API expects YYYY-MM-DD in Eastern-ish “game day”; use local calendar date.
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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
          team?: { name?: string };
          score?: number;
        };
        home?: {
          team?: { name?: string };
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

/** Browser/server fetch of today's MLB games. */
export async function fetchMlbLiveSlate(date = todayIsoDate()): Promise<MlbLiveSlate> {
  const url = `https://statsapi.mlb.com/api/v1/schedule?sportId=1&date=${date}&hydrate=linescore,team`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`MLB Stats API ${res.status}`);
  const json = (await res.json()) as MlbScheduleJson;
  return parseMlbSchedule(json, date);
}
