import { placeToRankTier } from "./rank-icons";
import type { League, StandingRow, Team } from "./types";

function winPct(t: Team): number {
  const g = t.wins + t.losses + t.ties;
  if (g === 0) return 0;
  return (t.wins + t.ties * 0.5) / g;
}

/** Sort standings: wins, then points for, then points against (lower better). */
export function computeStandings(league: League): StandingRow[] {
  const sorted = [...league.teams].sort((a, b) => {
    const pa = winPct(a);
    const pb = winPct(b);
    if (pb !== pa) return pb - pa;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    return a.pointsAgainst - b.pointsAgainst;
  });

  const leader = sorted[0];
  const leaderWins = leader?.wins ?? 0;
  const leaderLosses = leader?.losses ?? 0;

  return sorted.map((team, i) => {
    const place = i + 1;
    const gb =
      place === 1
        ? 0
        : (leaderWins - team.wins + (team.losses - leaderLosses)) / 2;
    return {
      place,
      team,
      gb: Math.max(0, gb),
      rankTier: placeToRankTier(place),
      pct: winPct(team),
      inPlayoffs: place <= league.playoffSpots,
    };
  });
}

export function getTeamPlace(league: League, teamId: string): number {
  const rows = computeStandings(league);
  return rows.find((r) => r.team.id === teamId)?.place ?? league.teams.length;
}

export function getUserTeam(league: League): Team | null {
  if (!league.userTeamId) return null;
  return league.teams.find((t) => t.id === league.userTeamId) ?? null;
}

export function weekMatchups(league: League, week: number) {
  return league.matchups.filter((m) => m.week === week);
}

/** Simple demo score for a player in a given week seed. */
export function simPlayerPoints(
  projection: number,
  week: number,
  playerId: string,
): number {
  let h = 0;
  const s = `${playerId}-${week}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const variance = ((h % 1000) / 1000) * 0.5 + 0.75; // 0.75–1.25
  return Math.round(projection * variance * 10) / 10;
}

export function scoreTeamWeek(
  team: Team,
  playerPoints: Map<string, number>,
  starterSlots: Set<string>,
): number {
  let total = 0;
  for (const slot of team.roster) {
    if (!slot.playerId) continue;
    if (!starterSlots.has(slot.slot) && slot.slot === "BN") continue;
    if (slot.slot === "BN") continue;
    total += playerPoints.get(slot.playerId) ?? 0;
  }
  return Math.round(total * 10) / 10;
}
