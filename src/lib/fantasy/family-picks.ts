/**
 * Beacon Family Pick League
 * Each week every family member picks one NFL team (to win) + one skill player.
 * Score = team result (10 win / 5 tie / 0 loss) + player fantasy points.
 */
import type { Player } from "./types";
import { simPlayerPoints } from "./logic";
import { allPlayers } from "./seed";
import {
  gameForTeam,
  simGameResult,
  teamPickPoints,
  weekSlate,
  type NflGame,
  type NflGameResult,
} from "./nfl-slate";

export const FAMILY_CODE = "BEACON-FAM";
export const FAMILY_START_WEEK = 2;
export const FAMILY_TOTAL_WEEKS = 18;
export const FAMILY_MAX_MEMBERS = 12;
export const FAMILY_TEAM_WIN = 10;
export const FAMILY_TEAM_TIE = 5;
export const FAMILY_MIN_READY_TO_LOCK = 2;

export interface FamilyWeekPick {
  teamId: string | null;
  playerId: string | null;
}

export interface FamilyMember {
  id: string;
  displayName: string;
  picksByWeek: Record<number, FamilyWeekPick>;
}

export interface FamilyMemberWeekScore {
  memberId: string;
  teamId: string | null;
  playerId: string | null;
  teamPts: number;
  playerPts: number;
  total: number;
  teamOutcome: "win" | "tie" | "loss" | "none";
}

export interface FamilyWeekResult {
  week: number;
  locked: boolean;
  games: Record<string, NflGameResult>;
  scores: Record<string, FamilyMemberWeekScore>;
  winnerIds: string[];
  source: "sim";
}

export interface FamilySeasonRow {
  memberId: string;
  displayName: string;
  totalPoints: number;
  weekWins: number;
  teamWins: number;
}

export interface FamilyPickState {
  joined: boolean;
  currentWeek: number;
  totalWeeks: number;
  activeMemberId: string | null;
  members: FamilyMember[];
  resultsByWeek: Record<number, FamilyWeekResult>;
}

export function createFamilyPick(): FamilyPickState {
  return {
    joined: false,
    currentWeek: FAMILY_START_WEEK,
    totalWeeks: FAMILY_TOTAL_WEEKS,
    activeMemberId: null,
    members: [],
    resultsByWeek: {},
  };
}

const SKILL_POSITIONS = new Set(["QB", "RB", "WR", "TE"]);

/** Named skill players only — no kickers, DST, or roster fillers. */
export function familyPlayerPool(): Player[] {
  return allPlayers("nfl")
    .filter((p) => !p.id.includes("-fill-"))
    .filter((p) => SKILL_POSITIONS.has(p.position))
    .sort((a, b) => b.projection - a.projection);
}

let memberSeq = 0;

function newMemberId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  memberSeq += 1;
  return `fam-${Date.now()}-${memberSeq}`;
}

export function weekPick(member: FamilyMember, week: number): FamilyWeekPick {
  return member.picksByWeek[week] ?? { teamId: null, playerId: null };
}

export function pickComplete(pick: FamilyWeekPick): boolean {
  return Boolean(pick.teamId && pick.playerId);
}

export function memberReady(member: FamilyMember, week: number): boolean {
  return pickComplete(weekPick(member, week));
}

export function readyMembers(state: FamilyPickState, week: number): FamilyMember[] {
  return state.members.filter((m) => memberReady(m, week));
}

export function activeMember(state: FamilyPickState): FamilyMember | null {
  if (!state.activeMemberId) return null;
  return state.members.find((m) => m.id === state.activeMemberId) ?? null;
}

export function startFamilyLeague(
  state: FamilyPickState,
  firstName: string,
): FamilyPickState {
  if (state.joined && state.members.length > 0) {
    return { ...state, joined: true };
  }
  const name = firstName.trim() || "Chad";
  const member: FamilyMember = {
    id: newMemberId(),
    displayName: name.slice(0, 24),
    picksByWeek: {},
  };
  return {
    ...state,
    joined: true,
    activeMemberId: member.id,
    members: [member],
  };
}

export function addFamilyMember(
  state: FamilyPickState,
  displayName: string,
): { state: FamilyPickState; error?: string; memberId?: string } {
  const name = displayName.trim().slice(0, 24);
  if (!name) return { state, error: "Need a name" };
  if (state.members.length >= FAMILY_MAX_MEMBERS) {
    return { state, error: `Family cap is ${FAMILY_MAX_MEMBERS}` };
  }
  const member: FamilyMember = {
    id: newMemberId(),
    displayName: name,
    picksByWeek: {},
  };
  return {
    state: {
      ...state,
      joined: true,
      activeMemberId: member.id,
      members: [...state.members, member],
    },
    memberId: member.id,
  };
}

export function removeFamilyMember(
  state: FamilyPickState,
  memberId: string,
): FamilyPickState {
  if (Object.values(state.resultsByWeek).some((r) => r.locked)) return state;
  const members = state.members.filter((m) => m.id !== memberId);
  if (members.length === state.members.length) return state;
  return {
    ...state,
    members,
    activeMemberId:
      state.activeMemberId === memberId
        ? (members[0]?.id ?? null)
        : state.activeMemberId,
    joined: members.length > 0,
  };
}

export function setActiveMember(
  state: FamilyPickState,
  memberId: string,
): FamilyPickState {
  if (!state.members.some((m) => m.id === memberId)) return state;
  return { ...state, activeMemberId: memberId };
}

function patchActivePick(
  state: FamilyPickState,
  week: number,
  patch: Partial<FamilyWeekPick>,
): FamilyPickState {
  if (state.resultsByWeek[week]?.locked) return state;
  const member = activeMember(state);
  if (!member) return state;
  const current = weekPick(member, week);
  const nextPick: FamilyWeekPick = { ...current, ...patch };
  return {
    ...state,
    members: state.members.map((m) =>
      m.id === member.id
        ? {
            ...m,
            picksByWeek: { ...m.picksByWeek, [week]: nextPick },
          }
        : m,
    ),
  };
}

export function setTeamPick(
  state: FamilyPickState,
  week: number,
  teamId: string,
): FamilyPickState {
  const game = gameForTeam(week, teamId);
  if (!game) return state;
  const member = activeMember(state);
  if (!member) return state;
  const current = weekPick(member, week);
  const nextTeam = current.teamId === teamId ? null : teamId;
  return patchActivePick(state, week, { teamId: nextTeam });
}

export function setPlayerPick(
  state: FamilyPickState,
  week: number,
  playerId: string,
): FamilyPickState {
  const pool = new Set(familyPlayerPool().map((p) => p.id));
  if (!pool.has(playerId)) return state;
  const member = activeMember(state);
  if (!member) return state;
  const current = weekPick(member, week);
  const nextPlayer = current.playerId === playerId ? null : playerId;
  return patchActivePick(state, week, { playerId: nextPlayer });
}

function teamOutcome(
  teamId: string | null,
  game: NflGame | null,
  result: NflGameResult | null,
): FamilyMemberWeekScore["teamOutcome"] {
  if (!teamId || !game || !result) return "none";
  if (result.outcome === "tie") return "tie";
  const won =
    (result.outcome === "home" && game.home === teamId) ||
    (result.outcome === "away" && game.away === teamId);
  return won ? "win" : "loss";
}

function scoreMemberWeek(
  member: FamilyMember,
  week: number,
  games: Record<string, NflGameResult>,
  pool: Map<string, Player>,
): FamilyMemberWeekScore {
  const pick = weekPick(member, week);
  const game = pick.teamId ? gameForTeam(week, pick.teamId) : null;
  const result = game ? (games[game.id] ?? null) : null;
  const teamPts =
    pick.teamId && game && result ? teamPickPoints(pick.teamId, game, result) : 0;
  const player = pick.playerId ? pool.get(pick.playerId) : undefined;
  const playerPts = player
    ? simPlayerPoints(player.projection, week, player.id)
    : 0;
  return {
    memberId: member.id,
    teamId: pick.teamId,
    playerId: pick.playerId,
    teamPts,
    playerPts,
    total: Math.round((teamPts + playerPts) * 10) / 10,
    teamOutcome: teamOutcome(pick.teamId, game, result),
  };
}

export function lockFamilyWeek(
  state: FamilyPickState,
  week: number,
): FamilyPickState {
  if (state.resultsByWeek[week]?.locked) return state;
  if (readyMembers(state, week).length < FAMILY_MIN_READY_TO_LOCK) return state;

  const slate = weekSlate(week);
  const games: Record<string, NflGameResult> = {};
  for (const game of slate) {
    games[game.id] = simGameResult(game);
  }
  const pool = new Map(familyPlayerPool().map((p) => [p.id, p]));
  const scores: Record<string, FamilyMemberWeekScore> = {};
  for (const member of state.members) {
    scores[member.id] = scoreMemberWeek(member, week, games, pool);
  }
  const readyScores = Object.values(scores).filter(
    (s) => s.teamId && s.playerId,
  );
  const best = readyScores.reduce((m, s) => Math.max(m, s.total), 0);
  const winnerIds = readyScores.filter((s) => s.total === best).map((s) => s.memberId);

  return {
    ...state,
    resultsByWeek: {
      ...state.resultsByWeek,
      [week]: {
        week,
        locked: true,
        games,
        scores,
        winnerIds,
        source: "sim",
      },
    },
  };
}

export function advanceFamilyWeek(state: FamilyPickState): FamilyPickState {
  if (state.currentWeek >= state.totalWeeks) return state;
  const locked = Boolean(state.resultsByWeek[state.currentWeek]?.locked);
  const ready = readyMembers(state, state.currentWeek).length;
  if (ready >= FAMILY_MIN_READY_TO_LOCK && !locked) return state;
  return {
    ...state,
    currentWeek: Math.min(state.currentWeek + 1, state.totalWeeks),
  };
}

export function setFamilyWeek(state: FamilyPickState, week: number): FamilyPickState {
  const w = Math.max(1, Math.min(state.totalWeeks, Math.floor(week)));
  return { ...state, currentWeek: w };
}

export function seasonStandings(state: FamilyPickState): FamilySeasonRow[] {
  const rows: FamilySeasonRow[] = state.members.map((m) => ({
    memberId: m.id,
    displayName: m.displayName,
    totalPoints: 0,
    weekWins: 0,
    teamWins: 0,
  }));
  const byId = new Map(rows.map((r) => [r.memberId, r]));
  for (const result of Object.values(state.resultsByWeek)) {
    if (!result.locked) continue;
    for (const winnerId of result.winnerIds) {
      const row = byId.get(winnerId);
      if (row) row.weekWins += 1;
    }
    for (const score of Object.values(result.scores)) {
      const row = byId.get(score.memberId);
      if (!row) continue;
      row.totalPoints = Math.round((row.totalPoints + score.total) * 10) / 10;
      if (score.teamOutcome === "win") row.teamWins += 1;
    }
  }
  return rows.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.weekWins !== a.weekWins) return b.weekWins - a.weekWins;
    if (b.teamWins !== a.teamWins) return b.teamWins - a.teamWins;
    return a.displayName.localeCompare(b.displayName);
  });
}

export function weekStatus(
  state: FamilyPickState,
  week: number,
): {
  readyCount: number;
  memberCount: number;
  locked: boolean;
  result: FamilyWeekResult | null;
  canLock: boolean;
} {
  const readyCount = readyMembers(state, week).length;
  const result = state.resultsByWeek[week] ?? null;
  return {
    readyCount,
    memberCount: state.members.length,
    locked: Boolean(result?.locked),
    result,
    canLock: readyCount >= FAMILY_MIN_READY_TO_LOCK && !result?.locked,
  };
}
