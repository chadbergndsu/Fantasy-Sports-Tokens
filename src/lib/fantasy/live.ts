import type { League, Matchup, Team, WeeklyAwards } from "./types";
import { playerMap } from "./seed";
import { simPlayerPoints } from "./logic";

/** Logistic-ish win probability from score differential + remaining games. */
export function winProbability(
  myPoints: number,
  oppPoints: number,
  liveProgress = 100,
): number {
  const remaining = Math.max(0, 100 - liveProgress) / 100;
  // Early games: pull toward 50%; late: trust differential
  const diff = myPoints - oppPoints;
  const scale = 8 + remaining * 20;
  const raw = 1 / (1 + Math.exp(-diff / scale));
  const blended = raw * (1 - remaining * 0.35) + 0.5 * remaining * 0.35;
  return Math.round(Math.min(0.97, Math.max(0.03, blended)) * 1000) / 10;
}

export function projectedFinal(
  current: number,
  liveProgress: number,
  baselineProjection: number,
): number {
  if (liveProgress >= 100) return current;
  const rem = (100 - liveProgress) / 100;
  // Blend remaining projection into current
  const remainingPts = baselineProjection * rem * 0.85;
  return Math.round((current + remainingPts) * 10) / 10;
}

export function teamWeekProjection(
  team: Team,
  sport: League["sport"],
  week: number,
): number {
  const players = playerMap(sport);
  let total = 0;
  for (const s of team.roster) {
    if (s.slot === "BN" || !s.playerId) continue;
    const p = players.get(s.playerId);
    if (!p) continue;
    const inj =
      p.injury === "O" || p.injury === "IR" ? 0.2 : p.injury === "Q" ? 0.75 : 1;
    total += simPlayerPoints(p.projection, week, p.id) * inj;
  }
  return Math.round(total * 10) / 10;
}

/** Enrich matchups for live scoreboard view. */
export function enrichMatchup(league: League, m: Matchup) {
  const home = league.teams.find((t) => t.id === m.home.teamId)!;
  const away = league.teams.find((t) => t.id === m.away.teamId)!;
  const progress =
    m.complete || m.week < league.currentWeek
      ? 100
      : m.week > league.currentWeek
        ? 0
        : (m.liveProgress ?? 55);

  const homeProjBase = teamWeekProjection(home, league.sport, m.week);
  const awayProjBase = teamWeekProjection(away, league.sport, m.week);
  const homeProj = projectedFinal(m.home.points, progress, homeProjBase);
  const awayProj = projectedFinal(m.away.points, progress, awayProjBase);
  const homeWin = winProbability(m.home.points, m.away.points, progress);
  const awayWin = Math.round((100 - homeWin) * 10) / 10;

  return {
    matchup: m,
    home,
    away,
    progress,
    homeProj,
    awayProj,
    homeWin,
    awayWin,
    isLive: progress > 0 && progress < 100,
    isFinal: progress >= 100 || m.complete,
  };
}

export function computeWeeklyAwards(
  league: League,
  week: number,
): WeeklyAwards | null {
  const ms = league.matchups.filter((m) => m.week === week && m.home.points + m.away.points > 0);
  if (ms.length === 0) return null;

  let highScore = -1;
  let highScoreTeamId = league.teams[0]!.id;
  let closestMargin = Infinity;
  let closestMatchupId = ms[0]!.id;
  let blowoutMargin = -1;
  let blowoutMatchupId = ms[0]!.id;

  for (const m of ms) {
    for (const side of [m.home, m.away]) {
      if (side.points > highScore) {
        highScore = side.points;
        highScoreTeamId = side.teamId;
      }
    }
    const margin = Math.abs(m.home.points - m.away.points);
    if (margin < closestMargin) {
      closestMargin = margin;
      closestMatchupId = m.id;
    }
    if (margin > blowoutMargin) {
      blowoutMargin = margin;
      blowoutMatchupId = m.id;
    }
  }

  // Bench boss: sum BN player points from matchup playerPoints if present
  let benchBossTeamId = league.teams[0]!.id;
  let benchPoints = -1;
  for (const t of league.teams) {
    const m = ms.find(
      (x) => x.home.teamId === t.id || x.away.teamId === t.id,
    );
    if (!m) continue;
    const side = m.home.teamId === t.id ? m.home : m.away;
    let bp = 0;
    for (const s of t.roster) {
      if (s.slot === "BN" && s.playerId) {
        bp += side.playerPoints[s.playerId] ?? 0;
      }
    }
    if (bp > benchPoints) {
      benchPoints = bp;
      benchBossTeamId = t.id;
    }
  }

  return {
    week,
    highScoreTeamId,
    highScore,
    closestMatchupId,
    closestMargin: Math.round(closestMargin * 10) / 10,
    blowoutMatchupId,
    blowoutMargin: Math.round(blowoutMargin * 10) / 10,
    benchBossTeamId,
    benchPoints: Math.round(benchPoints * 10) / 10,
  };
}

/**
 * Apply W/L/PF/PA for a completed matchup once (idempotent via settled flag).
 */
export function settleMatchupIntoStandings(
  league: League,
  matchupId: string,
): League {
  const m = league.matchups.find((x) => x.id === matchupId);
  if (!m || !m.complete || m.settled) return league;
  const teams = league.teams.map((t) => ({ ...t }));
  const home = teams.find((t) => t.id === m.home.teamId);
  const away = teams.find((t) => t.id === m.away.teamId);
  if (!home || !away) return league;
  home.pointsFor += m.home.points;
  home.pointsAgainst += m.away.points;
  away.pointsFor += m.away.points;
  away.pointsAgainst += m.home.points;
  if (m.home.points > m.away.points) {
    home.wins += 1;
    away.losses += 1;
  } else if (m.away.points > m.home.points) {
    away.wins += 1;
    home.losses += 1;
  } else {
    home.ties += 1;
    away.ties += 1;
  }
  const matchups = league.matchups.map((x) =>
    x.id === matchupId ? { ...x, settled: true, liveProgress: 100 } : x,
  );
  return { ...league, teams, matchups };
}

/** Finalize all complete but unsettled matchups for a week. */
export function finalizeWeek(league: League, week: number): League {
  let next = league;
  for (const m of league.matchups) {
    if (m.week !== week || !m.complete || m.settled) continue;
    next = settleMatchupIntoStandings(next, m.id);
  }
  return next;
}

/** Advance live progress for current-week incomplete matchups (demo tick). */
export function tickLiveScores(league: League): League {
  let matchups = league.matchups.map((m) => {
    if (m.week !== league.currentWeek) return m;
    if (m.complete) return { ...m, liveProgress: 100 };
    const prev = m.liveProgress ?? 40;
    const next = Math.min(100, prev + 7 + (m.id.length % 5));
    const complete = next >= 100;
    const scale = complete ? 1.08 : 1 + (next - prev) / 400;
    return {
      ...m,
      liveProgress: next,
      complete,
      gamesLive: complete ? 0 : Math.max(1, Math.ceil((100 - next) / 20)),
      gamesTotal: 8,
      home: {
        ...m.home,
        points: Math.round(m.home.points * scale * 10) / 10,
        projected: undefined,
      },
      away: {
        ...m.away,
        points: Math.round(m.away.points * scale * 10) / 10,
      },
    };
  });
  let next: League = { ...league, matchups };
  for (const m of matchups) {
    if (m.week === league.currentWeek && m.complete && !m.settled) {
      next = settleMatchupIntoStandings(next, m.id);
      matchups = next.matchups;
    }
  }
  return next;
}
