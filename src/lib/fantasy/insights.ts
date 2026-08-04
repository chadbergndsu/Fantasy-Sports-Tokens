/**
 * League intelligence — inspired by open-source fantasy analytics
 * (especially joeyagreco/leeger), not the usual Yahoo box score.
 *
 * Portable pure TypeScript: no vendor lock-in, runs offline on demo data.
 */
import type { League } from "./types";

export interface TeamInsight {
  teamId: string;
  teamName: string;
  isUser: boolean;
  wins: number;
  losses: number;
  ties: number;
  /** Points for / against */
  pf: number;
  pa: number;
  /** Pythagorean expected wins (Bill James-style, adapted to fantasy) */
  expectedWins: number;
  /** Actual wins − expected → positive = lucky record */
  luckWins: number;
  luckLabel: "lucky" | "fair" | "unlucky";
  /** Avg opponent PF among completed games (higher = harder schedule) */
  strengthOfSchedule: number;
  sosRank: number;
  /** Median PF of all teams this season — how “hot” the offense is */
  allPlayWins: number;
  allPlayLosses: number;
  allPlayPct: number;
  /** Running Elo after completed H2H games */
  elo: number;
  blurb: string;
}

export interface LeagueInsights {
  week: number;
  teams: TeamInsight[];
  /** Fun “season wrapped” lines */
  headlines: string[];
  methodNote: string;
}

const ELO_K = 24;
const ELO_START = 1500;

/** Bill James pythagorean with fantasy exponent ~1.8 */
export function pythagoreanWins(
  pf: number,
  pa: number,
  games: number,
  exp = 1.83,
): number {
  if (games <= 0) return 0;
  if (pf <= 0 && pa <= 0) return games / 2;
  if (pf <= 0) return 0;
  if (pa <= 0) return games;
  const pct = pf ** exp / (pf ** exp + pa ** exp);
  return Math.round(pct * games * 10) / 10;
}

export function eloExpected(ratingA: number, ratingB: number): number {
  return 1 / (1 + 10 ** ((ratingB - ratingA) / 400));
}

export function eloUpdate(
  rating: number,
  expected: number,
  score: 0 | 0.5 | 1,
  k = ELO_K,
): number {
  return Math.round(rating + k * (score - expected));
}

/**
 * Full league intelligence pass over completed matchups.
 * Algorithms borrowed from chess Elo + sabermetrics + fantasy “all-play”.
 */
export function computeLeagueInsights(league: League): LeagueInsights {
  const completed = league.matchups.filter((m) => m.complete);
  const gamesPlayed = new Map<string, number>();
  const oppPfSum = new Map<string, number>();
  const elo = new Map<string, number>();

  for (const t of league.teams) {
    gamesPlayed.set(t.id, 0);
    oppPfSum.set(t.id, 0);
    elo.set(t.id, ELO_START);
  }

  // Chronological Elo + SOS accumulation
  const ordered = [...completed].sort((a, b) => a.week - b.week || a.id.localeCompare(b.id));
  for (const m of ordered) {
    const h = m.home.teamId;
    const a = m.away.teamId;
    const hp = m.home.points;
    const ap = m.away.points;

    gamesPlayed.set(h, (gamesPlayed.get(h) ?? 0) + 1);
    gamesPlayed.set(a, (gamesPlayed.get(a) ?? 0) + 1);
    oppPfSum.set(h, (oppPfSum.get(h) ?? 0) + ap);
    oppPfSum.set(a, (oppPfSum.get(a) ?? 0) + hp);

    const rH = elo.get(h) ?? ELO_START;
    const rA = elo.get(a) ?? ELO_START;
    const eH = eloExpected(rH, rA);
    const eA = 1 - eH;
    let sH: 0 | 0.5 | 1 = 0.5;
    if (hp > ap) sH = 1;
    else if (hp < ap) sH = 0;
    elo.set(h, eloUpdate(rH, eH, sH));
    elo.set(a, eloUpdate(rA, eA, (1 - sH) as 0 | 0.5 | 1));
  }

  // All-play: each week, rank every team's score vs all others that week
  const allPlayW = new Map<string, number>();
  const allPlayL = new Map<string, number>();
  for (const t of league.teams) {
    allPlayW.set(t.id, 0);
    allPlayL.set(t.id, 0);
  }
  const weeks = new Set(completed.map((m) => m.week));
  for (const week of weeks) {
    const scores: { id: string; pts: number }[] = [];
    for (const m of completed.filter((x) => x.week === week)) {
      scores.push({ id: m.home.teamId, pts: m.home.points });
      scores.push({ id: m.away.teamId, pts: m.away.points });
    }
    for (let i = 0; i < scores.length; i++) {
      for (let j = 0; j < scores.length; j++) {
        if (i === j) continue;
        const a = scores[i]!;
        const b = scores[j]!;
        if (a.pts > b.pts) allPlayW.set(a.id, (allPlayW.get(a.id) ?? 0) + 1);
        else if (a.pts < b.pts) allPlayL.set(a.id, (allPlayL.get(a.id) ?? 0) + 1);
      }
    }
  }

  const raw = league.teams.map((t) => {
    const g = t.wins + t.losses + t.ties;
    const exp = pythagoreanWins(t.pointsFor, t.pointsAgainst, g);
    const luck = Math.round((t.wins + t.ties * 0.5 - exp) * 10) / 10;
    const gp = gamesPlayed.get(t.id) ?? 0;
    const sos = gp > 0 ? Math.round(((oppPfSum.get(t.id) ?? 0) / gp) * 10) / 10 : 0;
    const apW = allPlayW.get(t.id) ?? 0;
    const apL = allPlayL.get(t.id) ?? 0;
    const apT = apW + apL || 1;
    return {
      teamId: t.id,
      teamName: t.name,
      isUser: t.isUser,
      wins: t.wins,
      losses: t.losses,
      ties: t.ties,
      pf: t.pointsFor,
      pa: t.pointsAgainst,
      expectedWins: exp,
      luckWins: luck,
      luckLabel: (luck >= 0.8 ? "lucky" : luck <= -0.8 ? "unlucky" : "fair") as TeamInsight["luckLabel"],
      strengthOfSchedule: sos,
      sosRank: 0,
      allPlayWins: apW,
      allPlayLosses: apL,
      allPlayPct: Math.round((apW / apT) * 1000) / 1000,
      elo: elo.get(t.id) ?? ELO_START,
      blurb: "",
    };
  });

  const bySos = [...raw].sort((a, b) => b.strengthOfSchedule - a.strengthOfSchedule);
  bySos.forEach((row, i) => {
    const t = raw.find((x) => x.teamId === row.teamId);
    if (t) t.sosRank = i + 1;
  });

  for (const row of raw) {
    const bits: string[] = [];
    if (row.luckLabel === "lucky") bits.push("Record runs hot vs point margin");
    if (row.luckLabel === "unlucky") bits.push("Better than the record — tough breaks");
    if (row.sosRank <= 3) bits.push(`Brutal schedule (SOS #${row.sosRank})`);
    if (row.sosRank >= league.teams.length - 1) bits.push("Soft schedule so far");
    if (row.elo >= 1560) bits.push("Elo climbing");
    if (row.elo <= 1440) bits.push("Elo cooling");
    if (row.allPlayPct >= 0.6) bits.push("All-play beast");
    row.blurb = bits.slice(0, 2).join(" · ") || "Steady beacon path";
  }

  raw.sort((a, b) => b.elo - a.elo || b.pf - a.pf);

  const luckiest = [...raw].sort((a, b) => b.luckWins - a.luckWins)[0];
  const unluckiest = [...raw].sort((a, b) => a.luckWins - b.luckWins)[0];
  const hardest = [...raw].sort((a, b) => a.sosRank - b.sosRank)[0];
  const eloKing = raw[0];

  const headlines: string[] = [];
  if (luckiest && luckiest.luckWins > 0.5) {
    headlines.push(
      `${luckiest.teamName} is +${luckiest.luckWins} wins above Pythagorean — schedule/luck spike.`,
    );
  }
  if (unluckiest && unluckiest.luckWins < -0.5) {
    headlines.push(
      `${unluckiest.teamName} is ${unluckiest.luckWins} vs expected — don’t sleep on the points.`,
    );
  }
  if (hardest) {
    headlines.push(
      `Toughest road: ${hardest.teamName} (opponents avg ${hardest.strengthOfSchedule} PF).`,
    );
  }
  if (eloKing) {
    headlines.push(`Elo ladder leader: ${eloKing.teamName} (${eloKing.elo}).`);
  }

  return {
    week: league.currentWeek,
    teams: raw,
    headlines,
    methodNote:
      "Pythagorean expected W · schedule strength · all-play matrix · chess Elo — patterns from open fantasy analytics (leeger-style), not a paid Yahoo add-on.",
  };
}

export function insightForTeam(league: League, teamId: string): TeamInsight | null {
  return computeLeagueInsights(league).teams.find((t) => t.teamId === teamId) ?? null;
}
