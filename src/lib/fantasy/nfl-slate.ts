/**
 * Demo NFL slate for Family Pick League.
 * Every team plays every week (no byes) so a family pool never sits out.
 */
export interface NflTeam {
  id: string;
  city: string;
  name: string;
  conference: "AFC" | "NFC";
}

export interface NflGame {
  id: string;
  week: number;
  home: string;
  away: string;
}

export interface NflGameResult {
  gameId: string;
  homePts: number;
  awayPts: number;
  outcome: "home" | "away" | "tie";
}

export const NFL_TEAMS: readonly NflTeam[] = [
  { id: "BUF", city: "Buffalo", name: "Bills", conference: "AFC" },
  { id: "MIA", city: "Miami", name: "Dolphins", conference: "AFC" },
  { id: "NE", city: "New England", name: "Patriots", conference: "AFC" },
  { id: "NYJ", city: "New York", name: "Jets", conference: "AFC" },
  { id: "BAL", city: "Baltimore", name: "Ravens", conference: "AFC" },
  { id: "CIN", city: "Cincinnati", name: "Bengals", conference: "AFC" },
  { id: "CLE", city: "Cleveland", name: "Browns", conference: "AFC" },
  { id: "PIT", city: "Pittsburgh", name: "Steelers", conference: "AFC" },
  { id: "HOU", city: "Houston", name: "Texans", conference: "AFC" },
  { id: "IND", city: "Indianapolis", name: "Colts", conference: "AFC" },
  { id: "JAX", city: "Jacksonville", name: "Jaguars", conference: "AFC" },
  { id: "TEN", city: "Tennessee", name: "Titans", conference: "AFC" },
  { id: "DEN", city: "Denver", name: "Broncos", conference: "AFC" },
  { id: "KC", city: "Kansas City", name: "Chiefs", conference: "AFC" },
  { id: "LAC", city: "Los Angeles", name: "Chargers", conference: "AFC" },
  { id: "LV", city: "Las Vegas", name: "Raiders", conference: "AFC" },
  { id: "DAL", city: "Dallas", name: "Cowboys", conference: "NFC" },
  { id: "NYG", city: "New York", name: "Giants", conference: "NFC" },
  { id: "PHI", city: "Philadelphia", name: "Eagles", conference: "NFC" },
  { id: "WAS", city: "Washington", name: "Commanders", conference: "NFC" },
  { id: "CHI", city: "Chicago", name: "Bears", conference: "NFC" },
  { id: "DET", city: "Detroit", name: "Lions", conference: "NFC" },
  { id: "GB", city: "Green Bay", name: "Packers", conference: "NFC" },
  { id: "MIN", city: "Minnesota", name: "Vikings", conference: "NFC" },
  { id: "ATL", city: "Atlanta", name: "Falcons", conference: "NFC" },
  { id: "CAR", city: "Carolina", name: "Panthers", conference: "NFC" },
  { id: "NO", city: "New Orleans", name: "Saints", conference: "NFC" },
  { id: "TB", city: "Tampa Bay", name: "Buccaneers", conference: "NFC" },
  { id: "ARI", city: "Arizona", name: "Cardinals", conference: "NFC" },
  { id: "LAR", city: "Los Angeles", name: "Rams", conference: "NFC" },
  { id: "SEA", city: "Seattle", name: "Seahawks", conference: "NFC" },
  { id: "SF", city: "San Francisco", name: "49ers", conference: "NFC" },
] as const;

const TEAM_IDS = NFL_TEAMS.map((t) => t.id);

export const NFL_TEAM_BY_ID: Record<string, NflTeam> = Object.fromEntries(
  NFL_TEAMS.map((t) => [t.id, t]),
);

export function teamLabel(id: string): string {
  const t = NFL_TEAM_BY_ID[id];
  return t ? `${t.city} ${t.name}` : id;
}

/** Circle-method pairings so all 32 teams play every week. */
export function weekSlate(week: number): NflGame[] {
  const n = TEAM_IDS.length;
  const rotation = ((Math.max(1, week) - 1) % (n - 1) + (n - 1)) % (n - 1);
  const rest = TEAM_IDS.slice(1);
  const rotated = [...rest.slice(rotation), ...rest.slice(0, rotation)];
  const circle = [TEAM_IDS[0]!, ...rotated];
  const flip = week % 2 === 0;
  const games: NflGame[] = [];
  for (let i = 0; i < n / 2; i++) {
    const a = circle[i]!;
    const b = circle[n - 1 - i]!;
    const home = flip ? b : a;
    const away = flip ? a : b;
    games.push({
      id: `w${week}-${home}-${away}`,
      week,
      home,
      away,
    });
  }
  return games;
}

export function gameForTeam(week: number, teamId: string): NflGame | null {
  return weekSlate(week).find((g) => g.home === teamId || g.away === teamId) ?? null;
}

function hash01(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** Deterministic box score — home gets a slight bump. */
export function simGameResult(game: NflGame): NflGameResult {
  const u = hash01(`${game.id}-box`);
  const v = hash01(`${game.id}-box-b`);
  const homePts = 10 + Math.floor(u * 28) + 3;
  const awayPts = 10 + Math.floor(v * 28);
  let outcome: NflGameResult["outcome"];
  if (homePts > awayPts) outcome = "home";
  else if (awayPts > homePts) outcome = "away";
  else outcome = "tie";
  return { gameId: game.id, homePts, awayPts, outcome };
}

export function winningTeamId(game: NflGame, result: NflGameResult): string | null {
  switch (result.outcome) {
    case "home":
      return game.home;
    case "away":
      return game.away;
    case "tie":
      return null;
    default: {
      const _exhaustive: never = result.outcome;
      return _exhaustive;
    }
  }
}

export function teamPickPoints(
  teamId: string,
  game: NflGame,
  result: NflGameResult,
): number {
  if (result.outcome === "tie") return 5;
  const winner = winningTeamId(game, result);
  return winner === teamId ? 10 : 0;
}
