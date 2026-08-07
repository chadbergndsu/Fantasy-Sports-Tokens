import type { DraftPick, DraftState, Player, Team } from "./types";
import { DRAFT_SECONDS } from "./types";

/** Snake draft queue: rounds × teams, reversing every other round. */
export function buildSnakeQueue(teamIds: string[], rounds: number): string[] {
  const queue: string[] = [];
  for (let r = 0; r < rounds; r++) {
    const order = r % 2 === 0 ? teamIds : [...teamIds].reverse();
    for (const id of order) queue.push(id);
  }
  return queue;
}

export function emptyDraft(teamIds: string[], rounds: number): DraftState {
  return {
    status: "idle",
    secondsPerPick: DRAFT_SECONDS,
    secondsLeft: DRAFT_SECONDS,
    pickIndex: 0,
    pickQueue: buildSnakeQueue(teamIds, rounds),
    picks: [],
    rounds,
    humanSeatIds: [],
    paused: false,
  };
}

/** True if this seat is a claimed human manager (not CPU filler). */
export function isHumanDraftSeat(
  draft: DraftState,
  team: Pick<Team, "id" | "isUser"> | undefined | null,
): boolean {
  if (!team) return false;
  if (team.isUser) return true;
  return (draft.humanSeatIds ?? []).includes(team.id);
}

/** Ensure older persisted drafts have humanSeatIds / paused. */
export function normalizeDraft(
  draft: DraftState,
  userTeamId?: string | null,
): DraftState {
  const human = [...(draft.humanSeatIds ?? [])];
  if (userTeamId && !human.includes(userTeamId)) human.push(userTeamId);
  return {
    ...draft,
    humanSeatIds: human,
    paused: Boolean(draft.paused),
  };
}

export function draftFromRosterFill(
  teams: Team[],
  rounds: number,
): DraftState {
  const teamIds = teams.map((t) => t.id);
  const queue = buildSnakeQueue(teamIds, rounds);
  const picks: DraftPick[] = [];
  // Reconstruct picks by walking each team's roster order as if drafted in snake
  // Use roster slots filled in order; assign to queue order by overall
  const teamSlotIdx = new Map(teamIds.map((id) => [id, 0]));
  for (let overall = 0; overall < queue.length; overall++) {
    const teamId = queue[overall]!;
    const team = teams.find((t) => t.id === teamId);
    if (!team) continue;
    const si = teamSlotIdx.get(teamId) ?? 0;
    const slot = team.roster[si];
    teamSlotIdx.set(teamId, si + 1);
    if (!slot?.playerId) continue;
    const round = Math.floor(overall / teamIds.length) + 1;
    const pickInRound = (overall % teamIds.length) + 1;
    picks.push({
      overall: overall + 1,
      round,
      pickInRound,
      teamId,
      playerId: slot.playerId,
      auto: !team.isUser,
      at: new Date(Date.UTC(2026, 7, 1, 12, overall)).toISOString(),
    });
  }
  return {
    status: "complete",
    secondsPerPick: DRAFT_SECONDS,
    secondsLeft: 0,
    pickIndex: picks.length,
    pickQueue: queue,
    picks,
    rounds,
    humanSeatIds: teams.filter((t) => t.isUser).map((t) => t.id),
    paused: false,
  };
}

export function onTheClockTeamId(draft: DraftState): string | null {
  if (draft.status !== "live") return null;
  if (draft.pickIndex >= draft.pickQueue.length) return null;
  return draft.pickQueue[draft.pickIndex] ?? null;
}

export function draftComplete(draft: DraftState): boolean {
  return draft.pickIndex >= draft.pickQueue.length;
}

/** Best available player by projection, optional position need. */
export function cpuPickPlayer(
  available: Player[],
  roster: Team["roster"],
): Player | null {
  if (available.length === 0) return null;
  // Count empty non-flex slots by label so 2 RB needs both fill
  const emptyNeeds = roster
    .filter((s) => !s.playerId && s.slot !== "BN" && s.slot !== "FLEX" && s.slot !== "UTIL")
    .map((s) => s.slot);
  for (const needPos of emptyNeeds) {
    const match = [...available]
      .filter((p) => p.position === needPos)
      .sort((a, b) => b.projection - a.projection)[0];
    if (match) return match;
  }
  // Flex hole
  const needsFlex = roster.some((s) => !s.playerId && s.slot === "FLEX");
  if (needsFlex) {
    const flex = [...available]
      .filter((p) => p.position === "RB" || p.position === "WR" || p.position === "TE")
      .sort((a, b) => b.projection - a.projection)[0];
    if (flex) return flex;
  }
  return [...available].sort((a, b) => b.projection - a.projection)[0] ?? null;
}

export function canAssignPlayer(
  roster: Team["roster"],
  player: Player,
): boolean {
  const next = tryAssignPlayerToRoster(roster, player);
  return next !== null;
}

/** Place player on first empty matching slot (or BN). Returns null if no legal slot. */
export function tryAssignPlayerToRoster(
  roster: Team["roster"],
  player: Player,
): Team["roster"] | null {
  const next = roster.map((s) => ({ ...s }));
  const flexLike =
    player.position === "RB" || player.position === "WR" || player.position === "TE";
  const exact = next.findIndex((s) => !s.playerId && s.slot === player.position);
  if (exact >= 0) {
    next[exact] = { ...next[exact]!, playerId: player.id };
    return next;
  }
  const flex = next.findIndex(
    (s) =>
      !s.playerId &&
      (s.slot === "FLEX" || s.slot === "UTIL") &&
      (flexLike || s.slot === "UTIL"),
  );
  if (flex >= 0) {
    next[flex] = { ...next[flex]!, playerId: player.id };
    return next;
  }
  const bn = next.findIndex((s) => !s.playerId && s.slot === "BN");
  if (bn >= 0) {
    next[bn] = { ...next[bn]!, playerId: player.id };
    return next;
  }
  return null;
}

/** Place player on first empty matching slot (or BN). No-op if full. */
export function assignPlayerToRoster(
  roster: Team["roster"],
  player: Player,
): Team["roster"] {
  return tryAssignPlayerToRoster(roster, player) ?? roster.map((s) => ({ ...s }));
}

export function clearRosters(teams: Team[]): Team[] {
  return teams.map((t) => ({
    ...t,
    roster: t.roster.map((s) => ({ ...s, playerId: null })),
  }));
}
