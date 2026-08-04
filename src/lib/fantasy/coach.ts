import type { League, Player, StartSitAdvice, Team } from "./types";
import { simPlayerPoints } from "./logic";

function injuryPenalty(p: Player): number {
  if (p.injury === "O" || p.injury === "IR") return 0.15;
  if (p.injury === "Q") return 0.7;
  return 1;
}

/** Whether a player can occupy a roster slot label (BN/FLEX/UTIL flexible). */
export function playerEligibleForSlot(
  player: Pick<Player, "position">,
  slot: string,
): boolean {
  if (slot === "BN" || slot === "UTIL") return true;
  if (slot === "FLEX") {
    return (
      player.position === "RB" ||
      player.position === "WR" ||
      player.position === "TE"
    );
  }
  return player.position === slot;
}

/**
 * Swap players between two roster indices if both sides are position-eligible.
 * Empty slots are always allowed on either side.
 */
export function canSwapRosterSlots(
  roster: Team["roster"],
  slotA: number,
  slotB: number,
  players: Map<string, Player>,
): { ok: true } | { ok: false; error: string } {
  if (slotA === slotB) return { ok: false, error: "Pick two different slots" };
  if (
    slotA < 0 ||
    slotB < 0 ||
    slotA >= roster.length ||
    slotB >= roster.length
  ) {
    return { ok: false, error: "Bad slots" };
  }
  const a = roster[slotA]!;
  const b = roster[slotB]!;
  const playerA = a.playerId ? players.get(a.playerId) : null;
  const playerB = b.playerId ? players.get(b.playerId) : null;
  if (!playerA && !playerB) return { ok: false, error: "Both slots empty" };
  if (playerA && !playerEligibleForSlot(playerA, b.slot)) {
    return {
      ok: false,
      error: `${playerA.name} can’t play ${b.slot} (needs ${playerA.position})`,
    };
  }
  if (playerB && !playerEligibleForSlot(playerB, a.slot)) {
    return {
      ok: false,
      error: `${playerB.name} can’t play ${a.slot} (needs ${playerB.position})`,
    };
  }
  return { ok: true };
}

/** Weekly start/sit score = projection × injury × mild variance. */
export function lineupScore(
  player: Player,
  week: number,
): number {
  const base = simPlayerPoints(player.projection, week, player.id);
  return Math.round(base * injuryPenalty(player) * 10) / 10;
}

/**
 * Rank every rostered player and flag start vs sit.
 * Does not mutate roster — advice only (apply via swapLineup).
 */
export function startSitCoach(
  team: Team,
  players: Map<string, Player>,
  week: number,
): StartSitAdvice[] {
  const rows: StartSitAdvice[] = [];
  for (const slot of team.roster) {
    if (!slot.playerId) continue;
    const p = players.get(slot.playerId);
    if (!p) continue;
    const isStarter = slot.slot !== "BN";
    const score = lineupScore(p, week);
    let action: StartSitAdvice["action"] = isStarter ? "start" : "bench";
    let reason = isStarter
      ? `Locked into ${slot.slot} · score ${score}`
      : `On bench · score ${score}`;
    if (p.injury === "O" || p.injury === "IR") {
      action = "sit";
      reason = `Injury ${p.injury} — sit if possible`;
    } else if (p.injury === "Q") {
      reason = `Questionable — monitor · score ${score}`;
    }
    rows.push({
      playerId: p.id,
      name: p.name,
      position: p.position,
      slot: slot.slot,
      isStarter,
      score,
      action,
      reason,
    });
  }

  // Suggest swaps: highest bench > lowest starter (non-DST/K when possible)
  const starters = rows.filter((r) => r.isStarter && r.action !== "sit");
  const bench = rows.filter((r) => !r.isStarter && r.action !== "sit");
  const worstStarter = [...starters].sort((a, b) => a.score - b.score)[0];
  const bestBench = [...bench].sort((a, b) => b.score - a.score)[0];
  if (worstStarter && bestBench && bestBench.score > worstStarter.score + 1) {
    for (const r of rows) {
      if (r.playerId === bestBench.playerId) {
        r.action = "start";
        r.reason = `Start over ${worstStarter.name} (+${(bestBench.score - worstStarter.score).toFixed(1)})`;
      }
      if (r.playerId === worstStarter.playerId) {
        r.action = "sit";
        r.reason = `Consider sitting for ${bestBench.name}`;
      }
    }
  }

  return rows.sort((a, b) => b.score - a.score);
}

/** Optimal starter set by slot template (greedy by score). */
export function optimizedLineup(
  team: Team,
  players: Map<string, Player>,
  week: number,
): { slot: string; playerId: string | null }[] {
  const pool = team.roster
    .map((s) => (s.playerId ? players.get(s.playerId) : null))
    .filter((p): p is Player => Boolean(p))
    .map((p) => ({ p, score: lineupScore(p, week) }))
    .sort((a, b) => b.score - a.score);

  const used = new Set<string>();
  const result: { slot: string; playerId: string | null }[] = [];

  for (const slot of team.roster) {
    if (slot.slot === "BN") {
      result.push({ slot: "BN", playerId: null });
      continue;
    }
    const pick = pool.find(({ p }) => {
      if (used.has(p.id)) return false;
      if (slot.slot === "FLEX") {
        return p.position === "RB" || p.position === "WR" || p.position === "TE";
      }
      if (slot.slot === "UTIL") return true;
      return p.position === slot.slot;
    });
    if (pick) {
      used.add(pick.p.id);
      result.push({ slot: slot.slot, playerId: pick.p.id });
    } else {
      result.push({ slot: slot.slot, playerId: null });
    }
  }

  // Remaining to BN
  for (const { p } of pool) {
    if (used.has(p.id)) continue;
    const emptyBn = result.findIndex((r) => r.slot === "BN" && r.playerId === null);
    if (emptyBn >= 0) {
      result[emptyBn] = { slot: "BN", playerId: p.id };
      used.add(p.id);
    }
  }

  return result;
}

export function applyOptimizedRoster(
  team: Team,
  optimized: { slot: string; playerId: string | null }[],
): Team["roster"] {
  return optimized.map((o) => ({ slot: o.slot, playerId: o.playerId }));
}

export function powerRankBlurb(rank: number, score: number): string {
  if (rank === 1) return `Beacon hot streak · power ${score.toFixed(0)}`;
  if (rank <= 3) return `Cup contender · power ${score.toFixed(0)}`;
  if (rank <= 6) return `Playoff pace · power ${score.toFixed(0)}`;
  if (rank <= 8) return `Bubble watch · power ${score.toFixed(0)}`;
  return `Climbing mode · power ${score.toFixed(0)}`;
}

/** Power = win%*100 + PF/10 − PA/20 */
export function computePowerRanks(league: League) {
  const rows = league.teams.map((team) => {
    const g = team.wins + team.losses + team.ties || 1;
    const pct = (team.wins + team.ties * 0.5) / g;
    const score = pct * 100 + team.pointsFor / 10 - team.pointsAgainst / 20;
    return { team, score };
  });
  rows.sort((a, b) => b.score - a.score);
  return rows.map((r, i) => ({
    rank: i + 1,
    prevHint: i + 1,
    team: r.team,
    score: Math.round(r.score * 10) / 10,
    blurb: powerRankBlurb(i + 1, r.score),
  }));
}
