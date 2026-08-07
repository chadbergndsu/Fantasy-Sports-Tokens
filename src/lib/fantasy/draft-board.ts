/**
 * Snake draft board preview — pure view of pick order before/during draft.
 */
import type { DraftState, Team } from "./types";
import { buildSnakeQueue } from "./draft-live";

export interface DraftBoardCell {
  overall: number;
  round: number;
  pickInRound: number;
  teamId: string;
  teamName: string;
  ownerName: string;
  playerId: string | null;
  done: boolean;
  onClock: boolean;
}

export function buildDraftBoard(
  teams: Team[],
  draft: DraftState,
): DraftBoardCell[] {
  const byId = new Map(teams.map((t) => [t.id, t]));
  const queue =
    draft.pickQueue.length > 0
      ? draft.pickQueue
      : buildSnakeQueue(
          teams.map((t) => t.id),
          draft.rounds || teams[0]?.roster.length || 12,
        );
  const teamCount = teams.length || 1;
  return queue.map((teamId, i) => {
    const team = byId.get(teamId);
    const pick = draft.picks.find((p) => p.overall === i + 1);
    return {
      overall: i + 1,
      round: Math.floor(i / teamCount) + 1,
      pickInRound: (i % teamCount) + 1,
      teamId,
      teamName: team?.name ?? teamId,
      ownerName: team?.ownerName ?? "—",
      playerId: pick?.playerId ?? null,
      done: i < draft.pickIndex || Boolean(pick),
      onClock: draft.status === "live" && i === draft.pickIndex,
    };
  });
}

export function draftBoardByRound(cells: DraftBoardCell[]): DraftBoardCell[][] {
  const rounds = new Map<number, DraftBoardCell[]>();
  for (const c of cells) {
    const list = rounds.get(c.round) ?? [];
    list.push(c);
    rounds.set(c.round, list);
  }
  return [...rounds.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, row]) => row);
}
