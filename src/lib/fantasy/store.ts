import { create } from "zustand";
import { persist } from "zustand/middleware";
import { APP } from "./brand";
import {
  createInitialLeagues,
  createLeague,
  allPlayers,
  SLOT_TEMPLATES,
  seedTrophies,
  playerMap,
} from "./seed";
import {
  footballCalendar,
  shouldAutoLockLineups,
  weekForDate,
} from "./season";
import {
  applyNflWeekStats,
  resolveNflWeekStats,
} from "./nfl-live";
import { simPlayerPoints, scoreTeamWeek } from "./logic";
import {
  parseLeagueExport,
  serializeLeagueExport,
} from "./sync";
import {
  applyOptimizedRoster,
  canSwapRosterSlots,
  optimizedLineup,
} from "./coach";
import {
  canAssignPlayer,
  clearRosters,
  cpuPickPlayer,
  draftComplete,
  emptyDraft,
  isHumanDraftSeat,
  normalizeDraft,
  onTheClockTeamId,
  tryAssignPlayerToRoster,
} from "./draft-live";
import {
  canBid,
  cpuBidAmount,
  openAuction,
  reservedTokens,
  winningBid,
} from "./tokens";
import { VERSES } from "./bible";
import { finalizeWeek, tickLiveScores } from "./live";
import {
  advanceHrWeek,
  createHrDerby,
  joinHrDerby,
  lockAndScoreWeek,
  setHrCurrentWeek,
  toggleHitterPick,
  type HrSideId,
  type HrDerbyState,
} from "./hr-derby";
import { lockWeekWithLiveData, refreshWeekLiveData } from "./hr-live";
import { safeInternalHref } from "@/lib/utils/safe-href";

import type {
  ActivityItem,
  AppNotification,
  ChatMessage,
  FantasyState,
  League,
  Player,
  SportId,
  Team,
  TradeOffer,
} from "./types";
import { BEACON_TOKEN_START } from "./types";

interface FantasyActions {
  setDisplayName: (name: string) => void;
  joinLeague: (sport: SportId, code?: string) => { ok: boolean; error?: string };
  /** Join Chad vs John Home Run League as a side */
  joinHrDerby: (
    side: HrSideId,
    displayName?: string,
  ) => { ok: boolean; error?: string };
  /** @deprecated use joinHrDerby — maps name to john/chad */
  joinMlbAsGuest: (displayName?: string) => { ok: boolean; error?: string };
  setHrActiveSide: (side: HrSideId) => void;
  toggleHrPick: (playerId: string) => { ok: boolean; error?: string };
  /** Offline sim lock (fallback). Prefer lockHrWeekLive. */
  lockHrWeek: () => { ok: boolean; error?: string };
  /** Lock + score from real MLB game logs / IL / schedule */
  lockHrWeekLive: (opts?: {
    offlineSim?: boolean;
  }) => Promise<{ ok: boolean; error?: string; source?: string }>;
  /** Refresh live HR totals for current week (even after lock) */
  refreshHrLive: () => Promise<{ ok: boolean; error?: string; source?: string }>;
  advanceHrWeek: () => { ok: boolean; error?: string };
  setHrWeek: (week: number) => void;
  leaveLeague: (sport: SportId) => void;
  resetDemo: () => void;
  setLastSport: (sport: SportId | null) => void;
  advanceWeek: (sport: SportId) => void;
  setCurrentWeek: (sport: SportId, week: number) => void;
  /** Reset football league to 2026 undrafted Week 1 (keeps HR derby). */
  startSeason: (sport: SportId) => { ok: boolean; error?: string };
  /** Load mid-season sim for product demos / feature tours. */
  loadMidseasonDemo: (sport: SportId) => { ok: boolean; error?: string };
  /** Sync currentWeek from 2026 calendar (NFL/CFB only). */
  syncWeekFromCalendar: (sport: SportId) => { ok: boolean; error?: string };
  /** Claim a manager seat for draft night (preserves Ready roster names). */
  claimTeam: (
    sport: SportId,
    teamId: string,
  ) => { ok: boolean; error?: string };
  /** This device holds the live draft clock (device-local). */
  setDraftClockHost: (sport: SportId, on: boolean) => void;
  pauseDraft: (sport: SportId) => { ok: boolean; error?: string };
  resumeDraft: (sport: SportId) => { ok: boolean; error?: string };
  extendDraftClock: (
    sport: SportId,
    seconds?: number,
  ) => { ok: boolean; error?: string };
  /** Rename a manager seat for draft night roster sheet. */
  setTeamOwner: (
    sport: SportId,
    teamId: string,
    ownerName: string,
  ) => { ok: boolean; error?: string };
  /** Apply league snapshot from live room (remote peer / host). */
  applyRemoteLeague: (
    sport: SportId,
    league: League,
  ) => { ok: boolean; error?: string };
  /** Lock lineups when calendar says kickoff window passed. */
  applyCalendarLock: (
    sport: SportId,
  ) => { ok: boolean; locked: boolean; applied: boolean; error?: string };
  /** Score CFB week from projections (no free CFB box API like Sleeper). */
  scoreCfbWeekProjections: (opts?: {
    week?: number;
  }) => { ok: boolean; error?: string };
  /** Pull Sleeper weekly stats → our PPR onto NFL matchups. */
  scoreNflWeekLive: (opts?: {
    week?: number;
    markComplete?: boolean;
  }) => Promise<{ ok: boolean; error?: string; source?: string; note?: string }>;
  /** Serialize joined league for phone handoff. */
  exportLeagueJson: (sport: SportId) => { ok: boolean; json?: string; error?: string };
  /** Replace sport league from export JSON. */
  importLeagueJson: (
    raw: string,
  ) => { ok: boolean; error?: string; sport?: SportId };
  toggleLineupsLocked: (sport: SportId) => void;
  setCommissionerNote: (sport: SportId, note: string) => void;
  tickLiveScoreboard: (sport: SportId) => void;
  pushActivity: (sport: SportId, item: Omit<ActivityItem, "id" | "at" | "sport">) => void;
  /** Live draft */
  startLiveDraft: (sport: SportId) => void;
  draftTick: (sport: SportId) => void;
  makeDraftPick: (
    sport: SportId,
    playerId: string,
    opts?: { auto?: boolean },
  ) => { ok: boolean; error?: string };
  /** Beacon Tokens free agency */
  placeFaBid: (
    sport: SportId,
    playerId: string,
    amount: number,
  ) => { ok: boolean; error?: string };
  resolveFaAuction: (
    sport: SportId,
    playerId: string,
  ) => { ok: boolean; error?: string };
  /** Fellowship */
  postChat: (sport: SportId, text: string) => void;
  pinVerse: (sport: SportId, verseId: string) => void;
  toggleWatchRsvp: (sport: SportId) => void;
  /** Lineup */
  applyOptimalLineup: (sport: SportId) => { ok: boolean; error?: string };
  swapRosterSlots: (
    sport: SportId,
    slotA: number,
    slotB: number,
  ) => { ok: boolean; error?: string };
  /** Trades */
  proposeTrade: (
    sport: SportId,
    toTeamId: string,
    offerPlayerIds: string[],
    requestPlayerIds: string[],
    note?: string,
  ) => { ok: boolean; error?: string };
  respondTrade: (
    sport: SportId,
    tradeId: string,
    accept: boolean,
  ) => { ok: boolean; error?: string };
  /** Notifications */
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (n: Omit<AppNotification, "id" | "at" | "read">) => void;
}

export type FantasyStore = FantasyState & FantasyActions;

function welcomeNotes(): AppNotification[] {
  return [
    {
      id: "n-welcome",
      sport: null,
      title: "Welcome to Lighthouse Fantasy",
      body: "Home Run League (Chad vs John) · NFL · CFB — fellowship first.",
      at: new Date().toISOString(),
      read: false,
      href: "/",
    },
    {
      id: "n-cup",
      sport: "nfl",
      title: "Lighthouse Cup reminder",
      body: "Top 6 make the Cup. Check standings for the playoff cut line.",
      at: new Date().toISOString(),
      read: false,
      href: "/sport/nfl/standings",
    },
  ];
}

const initial = (): FantasyState => ({
  version: APP.version,
  profile: { displayName: "Guest Manager", guest: true },
  leagues: createInitialLeagues(),
  hrDerby: createHrDerby(),
  lastSport: null,
  notifications: welcomeNotes(),
  trophies: seedTrophies(),
  draftClockHost: { nfl: true, cfb: true },
});

function movePlayersBetweenTeams(
  from: Team,
  to: Team,
  fromIds: string[],
  toIds: string[],
  players: Map<string, Player>,
): { from: Team; to: Team } | null {
  const fromRoster = from.roster.map((s) => ({ ...s }));
  const toRoster = to.roster.map((s) => ({ ...s }));

  const pull = (roster: Team["roster"], ids: string[]) => {
    for (const id of ids) {
      const idx = roster.findIndex((s) => s.playerId === id);
      if (idx < 0) return false;
      roster[idx] = { ...roster[idx]!, playerId: null };
    }
    return true;
  };

  if (!pull(fromRoster, fromIds) || !pull(toRoster, toIds)) return null;

  const place = (roster: Team["roster"], ids: string[]) => {
    for (const id of ids) {
      const p = players.get(id);
      if (!p) return false;
      const next = tryAssignPlayerToRoster(roster, p);
      if (!next) return false;
      for (let i = 0; i < roster.length; i++) roster[i] = next[i]!;
    }
    return true;
  };

  if (!place(toRoster, fromIds) || !place(fromRoster, toIds)) return null;
  return {
    from: { ...from, roster: fromRoster },
    to: { ...to, roster: toRoster },
  };
}

const MAX_CHAT = 100;
const MAX_NOTIFICATIONS = 50;

function patchLeague(
  leagues: Record<SportId, League>,
  sport: SportId,
  patch: Partial<League> | ((L: League) => League),
): Record<SportId, League> {
  const cur = leagues[sport];
  const next = typeof patch === "function" ? patch(cur) : { ...cur, ...patch };
  return { ...leagues, [sport]: next };
}

function availablePlayers(league: League, sport: SportId): Player[] {
  const owned = new Set<string>();
  for (const t of league.teams) {
    for (const s of t.roster) {
      if (s.playerId) owned.add(s.playerId);
    }
  }
  for (const p of league.draft.picks) owned.add(p.playerId);
  return allPlayers(sport).filter((p) => !owned.has(p.id) || league.freeAgents.includes(p.id));
}

/** Players truly free (not on any roster). */
function freeAgentPool(league: League, sport: SportId): Player[] {
  const owned = new Set<string>();
  for (const t of league.teams) {
    for (const s of t.roster) {
      if (s.playerId) owned.add(s.playerId);
    }
  }
  return allPlayers(sport).filter((p) => !owned.has(p.id));
}

function applyDraftPick(
  league: League,
  sport: SportId,
  playerId: string,
  auto: boolean,
): { league: League; error?: string } {
  if (league.draft.status !== "live") {
    return { league, error: "Draft is not live" };
  }
  const teamId = onTheClockTeamId(league.draft);
  if (!teamId) return { league, error: "Draft complete" };

  const pool = freeAgentPool(league, sport);
  // During draft, freeAgents list is the pool
  const available = pool.filter(
    (p) =>
      league.freeAgents.includes(p.id) ||
      !league.teams.some((t) => t.roster.some((s) => s.playerId === p.id)),
  );
  // Prefer freeAgents list if populated
  const fromFa = allPlayers(sport).filter((p) => league.freeAgents.includes(p.id));
  const candidates = fromFa.length > 0 ? fromFa : available;
  const player = candidates.find((p) => p.id === playerId);
  if (!player) return { league, error: "Player not available" };

  const team = league.teams.find((t) => t.id === teamId);
  if (!team) return { league, error: "Team missing" };

  const overall = league.draft.pickIndex + 1;
  const teamCount = league.teams.length;
  const round = Math.floor(league.draft.pickIndex / teamCount) + 1;
  const pickInRound = (league.draft.pickIndex % teamCount) + 1;

  if (!canAssignPlayer(team.roster, player)) {
    return { league, error: "No open roster slot for this pick" };
  }
  const assigned = tryAssignPlayerToRoster(team.roster, player);
  if (!assigned) return { league, error: "Could not place pick" };

  const teams = league.teams.map((t) =>
    t.id === teamId ? { ...t, roster: assigned } : t,
  );

  const freeAgents = league.freeAgents.filter((id) => id !== playerId);
  const picks = [
    ...league.draft.picks,
    {
      overall,
      round,
      pickInRound,
      teamId,
      playerId,
      auto,
      at: new Date().toISOString(),
    },
  ];
  const pickIndex = league.draft.pickIndex + 1;
  const done = pickIndex >= league.draft.pickQueue.length;
  const draft = {
    ...league.draft,
    picks,
    pickIndex,
    secondsLeft: done ? 0 : league.draft.secondsPerPick,
    status: done ? ("complete" as const) : ("live" as const),
  };

  return {
    league: {
      ...league,
      teams,
      freeAgents,
      draft,
      phase: done ? "regular" : league.phase === "preseason" ? "draft" : league.phase,
    },
  };
}

function autoPickIfNeeded(league: League, sport: SportId): League {
  const L = league;
  const clock = onTheClockTeamId(L.draft);
  if (!clock || L.draft.status !== "live") return L;
  const team = L.teams.find((t) => t.id === clock);
  if (!team || isHumanDraftSeat(L.draft, team)) return L;
  const fa = allPlayers(sport).filter((p) => L.freeAgents.includes(p.id));
  const pick = cpuPickPlayer(fa, team.roster);
  if (!pick) return L;
  const res = applyDraftPick(L, sport, pick.id, true);
  return res.league;
}

/** Burst through CPU seats only — stop when a human is on the clock. */
function autoThroughCpu(league: League, sport: SportId, max = 20): League {
  let L = league;
  for (let i = 0; i < max; i++) {
    const clock = onTheClockTeamId(L.draft);
    const t = L.teams.find((x) => x.id === clock);
    if (!t || isHumanDraftSeat(L.draft, t) || L.draft.status !== "live") break;
    L = autoPickIfNeeded(L, sport);
  }
  return L;
}

export const useFantasyStore = create<FantasyStore>()(
  persist(
    (set, get) => ({
      ...initial(),

      setDisplayName: (name) =>
        set((s) => ({
          profile: { ...s.profile, displayName: name.trim() || "Guest Manager" },
        })),

      joinLeague: (sport, code) => {
        if (sport === "mlb") {
          const c = (code ?? "").trim().toUpperCase();
          if (c && c !== "BEACON-HR" && c !== "BEACON-MLB") {
            return { ok: false, error: "Wrong code. Demo invite is BEACON-HR" };
          }
          // Default join as Chad when using generic sport signup
          return get().joinHrDerby("chad", get().profile.displayName);
        }
        const league = get().leagues[sport];
        if (code && code.trim().toUpperCase() !== league.code) {
          return { ok: false, error: `Wrong code. Demo invite is ${league.code}` };
        }
        const rebuilt = createLeague(sport, true);
        const display = get().profile.displayName;
        const teams = rebuilt.teams.map((t) =>
          t.isUser ? { ...t, ownerName: display } : t,
        );
        set((s) => ({
          leagues: {
            ...s.leagues,
            [sport]: {
              ...rebuilt,
              teams,
              joined: true,
              userTeamId: teams.find((t) => t.isUser)?.id ?? null,
              activity: [
                {
                  id: `act-join-${Date.now()}`,
                  sport,
                  kind: "system" as const,
                  title: `${display} joined the league`,
                  body: "Welcome to the Beacon League.",
                  at: new Date().toISOString(),
                  href: `/sport/${sport}/scoreboard`,
                },
                ...rebuilt.activity,
              ],
            },
          },
          lastSport: sport,
          profile: { ...s.profile, displayName: display },
          notifications: [
            {
              id: `n-join-${sport}-${Date.now()}`,
              sport,
              title: `You're in — ${rebuilt.name}`,
              body: "Open Live scores or your roster. Fellowship first!",
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/scoreboard`,
            },
            ...s.notifications,
          ],
        }));
        return { ok: true };
      },

      joinHrDerby: (side, displayName) => {
        const name =
          (displayName?.trim() || (side === "chad" ? "Chad" : "John")) ||
          (side === "chad" ? "Chad" : "John");
        set((s) => ({
          profile: { ...s.profile, displayName: name, guest: true },
          hrDerby: joinHrDerby(s.hrDerby as HrDerbyState, side, name),
          lastSport: "mlb",
          leagues: {
            ...s.leagues,
            mlb: {
              ...s.leagues.mlb,
              joined: true,
              name: "LBC Beacon Home Run League",
              code: "BEACON-HR",
              commissionerNote: `💥 Home Run League — Chad vs John. Pick 3 hitters each week. Most HRs wins. Welcome ${name}!`,
            },
          },
          notifications: [
            {
              id: `n-hr-${Date.now()}`,
              sport: "mlb",
              title: `You're in as ${name}`,
              body: "Pick 3 hitters for this week who will go yard.",
              at: new Date().toISOString(),
              read: false,
              href: "/sport/mlb/picks",
            },
            ...s.notifications,
          ],
        }));
        return { ok: true };
      },

      joinMlbAsGuest: (displayName) => {
        const name = (displayName ?? "John").trim() || "John";
        const side: HrSideId = /chad/i.test(name) ? "chad" : "john";
        return get().joinHrDerby(side, name);
      },

      setHrActiveSide: (side) => {
        set((s) => ({
          hrDerby: { ...s.hrDerby, activeSide: side },
          profile: {
            ...s.profile,
            displayName: s.hrDerby.sides[side].displayName,
          },
        }));
      },

      toggleHrPick: (playerId) => {
        const hr = get().hrDerby as HrDerbyState;
        if (!hr.joined) return { ok: false, error: "Join as Chad or John first" };
        const week = hr.currentWeek;
        if (hr.resultsByWeek[week]?.locked) {
          return { ok: false, error: "This week is locked" };
        }
        const next = toggleHitterPick(hr, hr.activeSide, week, playerId);
        set({ hrDerby: next });
        return { ok: true };
      },

      lockHrWeek: () => {
        const hr = get().hrDerby as HrDerbyState;
        const week = hr.currentWeek;
        if (!hr.sides.chad.picksByWeek[week]?.length || hr.sides.chad.picksByWeek[week]!.length < 3) {
          return { ok: false, error: "Chad still needs 3 picks" };
        }
        if (!hr.sides.john.picksByWeek[week]?.length || hr.sides.john.picksByWeek[week]!.length < 3) {
          return { ok: false, error: "John still needs 3 picks" };
        }
        if (hr.resultsByWeek[week]?.locked) {
          return { ok: false, error: "Already locked" };
        }
        set({ hrDerby: lockAndScoreWeek(hr, week) });
        return { ok: true };
      },

      lockHrWeekLive: async (opts) => {
        const snap = get().hrDerby as HrDerbyState;
        const week = snap.currentWeek;
        const pickKey = JSON.stringify({
          c: snap.sides.chad.picksByWeek[week],
          j: snap.sides.john.picksByWeek[week],
        });
        try {
          const mode = opts?.offlineSim ? "offline-sim" : "competitive";
          const res = await lockWeekWithLiveData(snap, week, mode);
          if ("error" in res) return { ok: false, error: res.error };
          // Re-check after await — abort if picks/week changed
          const now = get().hrDerby as HrDerbyState;
          if (now.currentWeek !== week) {
            return { ok: false, error: "Week changed during scoring — try again" };
          }
          const pickKeyNow = JSON.stringify({
            c: now.sides.chad.picksByWeek[week],
            j: now.sides.john.picksByWeek[week],
          });
          if (pickKeyNow !== pickKey) {
            return { ok: false, error: "Picks changed during scoring — try again" };
          }
          if (now.resultsByWeek[week]?.locked) {
            return { ok: false, error: "Already locked" };
          }
          // Merge results onto latest state (preserve any side switches)
          set({
            hrDerby: {
              ...now,
              resultsByWeek: {
                ...now.resultsByWeek,
                [week]: res.state.resultsByWeek[week]!,
              },
              season: res.state.season,
            },
          });
          return { ok: true, source: res.bundle.source };
        } catch (e) {
          return {
            ok: false,
            error:
              e instanceof Error
                ? `${e.message} — use offline sim if needed`
                : "Live score failed",
          };
        }
      },

      refreshHrLive: async () => {
        const snap = get().hrDerby as HrDerbyState;
        const week = snap.currentWeek;
        try {
          const res = await refreshWeekLiveData(snap, week, "competitive");
          if ("error" in res) return { ok: false, error: res.error };
          const now = get().hrDerby as HrDerbyState;
          if (now.currentWeek !== week) {
            return { ok: false, error: "Week changed during refresh" };
          }
          set({
            hrDerby: {
              ...now,
              resultsByWeek: {
                ...now.resultsByWeek,
                [week]: res.state.resultsByWeek[week]!,
              },
              season: res.state.season,
            },
          });
          return { ok: true, source: res.bundle.source };
        } catch (e) {
          return {
            ok: false,
            error: e instanceof Error ? e.message : "Refresh failed",
          };
        }
      },

      advanceHrWeek: () => {
        const hr = get().hrDerby as HrDerbyState;
        const week = hr.currentWeek;
        const both =
          (hr.sides.chad.picksByWeek[week]?.length ?? 0) >= 3 &&
          (hr.sides.john.picksByWeek[week]?.length ?? 0) >= 3;
        if (both && !hr.resultsByWeek[week]?.locked) {
          return {
            ok: false,
            error: "Lock & score this week before advancing",
          };
        }
        set({ hrDerby: advanceHrWeek(hr) });
        return { ok: true };
      },

      setHrWeek: (week) => {
        set((s) => ({
          hrDerby: setHrCurrentWeek(s.hrDerby as HrDerbyState, week),
        }));
      },

      leaveLeague: (sport) => {
        set((s) => ({
          leagues: {
            ...s.leagues,
            [sport]: createLeague(sport, false),
          },
          ...(sport === "mlb" ? { hrDerby: createHrDerby() } : {}),
        }));
      },

      resetDemo: () => set(initial()),

      setLastSport: (sport) => set({ lastSport: sport }),

      advanceWeek: (sport) => {
        const cur = get().leagues[sport];
        if (cur.currentWeek >= cur.totalWeeks) return;
        // Settle current week standings, then open next
        let settled = finalizeWeek(cur, cur.currentWeek);
        settled = {
          ...settled,
          matchups: settled.matchups.map((m) =>
            m.week === cur.currentWeek && !m.complete
              ? { ...m, complete: true, liveProgress: 100 }
              : m,
          ),
        };
        settled = finalizeWeek(settled, cur.currentWeek);
        const week = Math.min(cur.currentWeek + 1, cur.totalWeeks);
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            ...settled,
            currentWeek: week,
            activity: [
              {
                id: `act-week-${week}-${Date.now()}`,
                sport,
                kind: "system" as const,
                title: `Week ${week} is open`,
                body: "Prior week settled. Set your lineup before lock.",
                at: new Date().toISOString(),
                href: `/sport/${sport}/coach`,
              },
              ...settled.activity,
            ].slice(0, 40),
          }),
        }));
      },

      setCurrentWeek: (sport, week) => {
        const cur = get().leagues[sport];
        const w = Math.max(1, Math.min(week, cur.totalWeeks));
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, { currentWeek: w }),
        }));
      },

      startSeason: (sport) => {
        if (sport === "mlb") {
          return {
            ok: false,
            error: "Use Home Run League picks for MLB — startSeason is for NFL/CFB.",
          };
        }
        const display = get().profile.displayName;
        const rebuilt = createLeague(sport, true, { mode: "preseason" });
        const teams = rebuilt.teams.map((t) =>
          t.isUser ? { ...t, ownerName: display } : t,
        );
        set((s) => ({
          leagues: {
            ...s.leagues,
            [sport]: {
              ...rebuilt,
              teams,
              joined: true,
              userTeamId: teams.find((t) => t.isUser)?.id ?? null,
            },
          },
          lastSport: sport,
          notifications: [
            {
              id: `n-season-${sport}-${Date.now()}`,
              sport,
              title: `${rebuilt.seasonYear} season ready`,
              body: "Undrafted Week 1 — claim teams and open Draft.",
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/draft`,
            },
            ...s.notifications,
          ].slice(0, MAX_NOTIFICATIONS),
        }));
        return { ok: true };
      },

      loadMidseasonDemo: (sport) => {
        if (sport === "mlb") {
          return { ok: false, error: "MLB uses Home Run League — not midseason demo." };
        }
        const display = get().profile.displayName;
        const rebuilt = createLeague(sport, true, { mode: "midseason-demo" });
        const teams = rebuilt.teams.map((t) =>
          t.isUser ? { ...t, ownerName: display } : t,
        );
        set((s) => ({
          leagues: {
            ...s.leagues,
            [sport]: {
              ...rebuilt,
              teams,
              joined: true,
              userTeamId: teams.find((t) => t.isUser)?.id ?? null,
            },
          },
          lastSport: sport,
          notifications: [
            {
              id: `n-demo-${sport}-${Date.now()}`,
              sport,
              title: "Mid-season demo loaded",
              body: "Feature tour with simulated scores — not the real 2026 season.",
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/scoreboard`,
            },
            ...s.notifications,
          ].slice(0, MAX_NOTIFICATIONS),
        }));
        return { ok: true };
      },

      syncWeekFromCalendar: (sport) => {
        if (sport !== "nfl" && sport !== "cfb") {
          return { ok: false, error: "Calendar sync is for NFL/CFB only." };
        }
        const cal = footballCalendar(sport);
        const week = weekForDate(cal);
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, { currentWeek: week }),
        }));
        return { ok: true };
      },

      claimTeam: (sport, teamId) => {
        const L = get().leagues[sport];
        if (!L.joined) return { ok: false, error: "Join the league first." };
        const target = L.teams.find((t) => t.id === teamId);
        if (!target) return { ok: false, error: "Team not found." };
        const display = get().profile.displayName;
        const teams = L.teams.map((t) => {
          if (t.id === teamId) {
            // Keep Ready sheet names — claim only moves the local seat pointer
            return { ...t, isUser: true };
          }
          if (t.isUser) {
            return { ...t, isUser: false };
          }
          return t;
        });
        const humanSeatIds = [
          ...new Set([...(L.draft.humanSeatIds ?? []), teamId]),
        ];
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            teams,
            userTeamId: teamId,
            draft: normalizeDraft(
              { ...L.draft, humanSeatIds },
              teamId,
            ),
            activity: [
              {
                id: `act-claim-${Date.now()}`,
                sport,
                kind: "system" as const,
                title: `${display} claimed ${target.name}`,
                body: `Seat for ${target.ownerName} — names stay on the roster sheet.`,
                at: new Date().toISOString(),
                href: `/sport/${sport}/teams/${teamId}`,
              },
              ...L.activity,
            ],
          }),
        }));
        return { ok: true };
      },

      setDraftClockHost: (sport, on) => {
        if (sport !== "nfl" && sport !== "cfb") return;
        set((s) => ({
          draftClockHost: { ...s.draftClockHost, [sport]: on },
        }));
      },

      pauseDraft: (sport) => {
        const L = get().leagues[sport];
        if (L.draft.status !== "live") {
          return { ok: false, error: "Draft is not live" };
        }
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            draft: { ...L.draft, paused: true },
          }),
        }));
        return { ok: true };
      },

      resumeDraft: (sport) => {
        const L = get().leagues[sport];
        if (L.draft.status !== "live") {
          return { ok: false, error: "Draft is not live" };
        }
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            draft: { ...L.draft, paused: false },
          }),
        }));
        return { ok: true };
      },

      extendDraftClock: (sport, seconds = 30) => {
        const L = get().leagues[sport];
        if (L.draft.status !== "live") {
          return { ok: false, error: "Draft is not live" };
        }
        const add = Math.max(5, Math.min(120, seconds));
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            draft: {
              ...L.draft,
              secondsLeft: L.draft.secondsLeft + add,
              paused: false,
            },
          }),
        }));
        return { ok: true };
      },

      setTeamOwner: (sport, teamId, ownerName) => {
        const L = get().leagues[sport];
        if (!L.joined) return { ok: false, error: "Join the league first." };
        const name = ownerName.trim().slice(0, 40);
        if (!name) return { ok: false, error: "Name required" };
        const teams = L.teams.map((t) =>
          t.id === teamId ? { ...t, ownerName: name } : t,
        );
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, { teams }),
        }));
        return { ok: true };
      },

      applyRemoteLeague: (sport, league) => {
        if (league.sport !== sport) {
          return { ok: false, error: "Sport mismatch" };
        }
        if (!Array.isArray(league.teams) || !Array.isArray(league.matchups)) {
          return { ok: false, error: "Invalid league" };
        }
        const local = get().leagues[sport];
        const localUserId = local.userTeamId;
        // Preserve this device's seat identity — synced league must not clobber isUser
        const teams = league.teams.map((t) => ({
          ...t,
          isUser: Boolean(localUserId && t.id === localUserId),
        }));
        const humanSeatIds = [
          ...new Set([
            ...(league.draft.humanSeatIds ?? []),
            ...(local.draft.humanSeatIds ?? []),
            ...(localUserId ? [localUserId] : []),
          ]),
        ];
        set((s) => ({
          leagues: {
            ...s.leagues,
            [sport]: {
              ...league,
              joined: true,
              userTeamId: localUserId,
              teams,
              draft: normalizeDraft(
                { ...league.draft, humanSeatIds },
                localUserId,
              ),
            },
          },
          lastSport: sport,
        }));
        return { ok: true };
      },

      applyCalendarLock: (sport) => {
        if (sport !== "nfl" && sport !== "cfb") {
          return {
            ok: false,
            locked: false,
            applied: false,
            error: "Football only",
          };
        }
        const L = get().leagues[sport];
        if (!L.joined) {
          return { ok: false, locked: false, applied: false, error: "Join first" };
        }
        if (L.draft.status !== "complete") {
          return { ok: true, locked: false, applied: false };
        }
        const should = shouldAutoLockLineups(sport, L.currentWeek);
        if (!should) {
          return { ok: true, locked: L.lineupsLocked, applied: false };
        }
        if (L.lineupsLocked) {
          return { ok: true, locked: true, applied: false };
        }
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            lineupsLocked: true,
            activity: [
              {
                id: `act-autolock-${Date.now()}`,
                sport,
                kind: "commissioner" as const,
                title: "Lineups auto-locked",
                body: `Calendar lock window hit for Week ${L.currentWeek}.`,
                at: new Date().toISOString(),
                href: `/sport/${sport}/roster`,
              },
              ...L.activity,
            ],
          }),
          notifications: [
            {
              id: `n-autolock-${Date.now()}`,
              sport,
              title: "Lineups locked for kickoff",
              body: `Week ${L.currentWeek} starters are frozen.`,
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/roster`,
            },
            ...s.notifications,
          ].slice(0, MAX_NOTIFICATIONS),
        }));
        return { ok: true, locked: true, applied: true };
      },

      scoreCfbWeekProjections: (opts) => {
        const sport: SportId = "cfb";
        const L = get().leagues[sport];
        if (!L.joined) return { ok: false, error: "Join CFB first." };
        if (L.draft.status !== "complete") {
          return { ok: false, error: "Finish the draft first." };
        }
        const week = opts?.week ?? L.currentWeek;
        const pmap = playerMap(sport);
        const teamsById = new Map(L.teams.map((t) => [t.id, t]));
        const matchups = L.matchups.map((m) => {
          if (m.week !== week) return m;
          const scoreSide = (teamId: string) => {
            const team = teamsById.get(teamId)!;
            const pts = new Map<string, number>();
            const playerPoints: Record<string, number> = {};
            for (const s of team.roster) {
              if (!s.playerId) continue;
              const p = pmap.get(s.playerId);
              const v = p
                ? simPlayerPoints(p.projection, week, p.id)
                : 0;
              pts.set(s.playerId, v);
              playerPoints[s.playerId] = v;
            }
            const starters = new Set(
              team.roster.filter((x) => x.slot !== "BN").map((x) => x.slot),
            );
            return {
              points: scoreTeamWeek(team, pts, starters),
              playerPoints,
            };
          };
          const home = scoreSide(m.home.teamId);
          const away = scoreSide(m.away.teamId);
          return {
            ...m,
            complete: false,
            settled: false,
            liveProgress: 70,
            gamesLive: 2,
            gamesTotal: 8,
            home: { ...m.home, ...home },
            away: { ...m.away, ...away },
          };
        });
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            matchups,
            activity: [
              {
                id: `act-cfb-proj-${Date.now()}`,
                sport,
                kind: "score" as const,
                title: `Week ${week} projection score`,
                body: "CFB uses projection sim until a free box-score feed is wired.",
                at: new Date().toISOString(),
                href: `/sport/${sport}/scoreboard`,
              },
              ...L.activity,
            ],
          }),
        }));
        return { ok: true };
      },

      scoreNflWeekLive: async (opts) => {
        const sport: SportId = "nfl";
        const L = get().leagues[sport];
        if (!L.joined) return { ok: false, error: "Join NFL first." };
        const week = opts?.week ?? L.currentWeek;
        try {
          const bundle = await resolveNflWeekStats({ week });
          if (Object.keys(bundle.bySleeperId).length === 0) {
            return {
              ok: false,
              error: "No Sleeper stats yet for that week.",
              source: bundle.source,
              note: "Preseason or empty week — try after kickoff, or load mid-season demo.",
            };
          }
          const applied = applyNflWeekStats(L, bundle, week, {
            markComplete: opts?.markComplete ?? false,
            liveProgress: opts?.markComplete ? 100 : 88,
          });
          set((s) => ({
            leagues: patchLeague(s.leagues, sport, {
              ...applied.league,
              activity: [
                {
                  id: `act-nfl-live-${Date.now()}`,
                  sport,
                  kind: "score" as const,
                  title: `Week ${week} scored from Sleeper`,
                  body: `${applied.scoredPlayers} players with points · ${bundle.season} ${bundle.seasonType} · our PPR`,
                  at: new Date().toISOString(),
                  href: `/sport/${sport}/scoreboard`,
                },
                ...applied.league.activity,
              ],
            }),
            notifications: [
              {
                id: `n-nfl-live-${Date.now()}`,
                sport,
                title: `NFL Week ${week} live scores`,
                body: applied.note ?? `Source: Sleeper ${bundle.season} W${week}`,
                at: new Date().toISOString(),
                read: false,
                href: `/sport/${sport}/scoreboard`,
              },
              ...s.notifications,
            ].slice(0, MAX_NOTIFICATIONS),
          }));
          return {
            ok: true,
            source: `sleeper:${bundle.season}:w${week}`,
            note: applied.note,
          };
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Live score failed";
          return { ok: false, error: msg };
        }
      },

      exportLeagueJson: (sport) => {
        const L = get().leagues[sport];
        if (!L.joined) return { ok: false, error: "Join the league first." };
        return { ok: true, json: serializeLeagueExport(L) };
      },

      importLeagueJson: (raw) => {
        const parsed = parseLeagueExport(raw);
        if (!parsed.ok) return { ok: false, error: parsed.error };
        const { sport, league } = parsed.payload;
        set((s) => ({
          leagues: {
            ...s.leagues,
            [sport]: { ...league, joined: true },
          },
          lastSport: sport,
          notifications: [
            {
              id: `n-import-${Date.now()}`,
              sport,
              title: `Imported ${league.name}`,
              body: `Handoff from ${parsed.payload.exportedAt}`,
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}`,
            },
            ...s.notifications,
          ].slice(0, MAX_NOTIFICATIONS),
        }));
        return { ok: true, sport };
      },

      toggleLineupsLocked: (sport) => {
        const cur = get().leagues[sport];
        const locked = !cur.lineupsLocked;
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            lineupsLocked: locked,
            activity: [
              {
                id: `act-lock-${Date.now()}`,
                sport,
                kind: "commissioner" as const,
                title: locked ? "Lineups locked" : "Lineups unlocked",
                body: locked
                  ? "Commissioner locked lineups for kickoff."
                  : "Commissioner unlocked lineups — make changes freely.",
                at: new Date().toISOString(),
                href: `/sport/${sport}/commissioner`,
              },
              ...cur.activity,
            ],
          }),
          notifications: [
            {
              id: `n-lock-${Date.now()}`,
              sport,
              title: locked ? "Lineups locked" : "Lineups unlocked",
              body: cur.name,
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/roster`,
            },
            ...s.notifications,
          ],
        }));
      },

      setCommissionerNote: (sport, note) => {
        const text = note.trim();
        if (!text) return;
        const cur = get().leagues[sport];
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            commissionerNote: text,
            activity: [
              {
                id: `act-note-${Date.now()}`,
                sport,
                kind: "commissioner" as const,
                title: "Commissioner announcement",
                body: text,
                at: new Date().toISOString(),
                href: `/sport/${sport}`,
              },
              ...cur.activity,
            ],
            chat: [
              ...cur.chat,
              {
                id: `chat-comm-${Date.now()}`,
                sport,
                kind: "system" as const,
                author: "Commissioner",
                teamId: null,
                text,
                at: new Date().toISOString(),
              },
            ],
          }),
          notifications: [
            {
              id: `n-comm-${Date.now()}`,
              sport,
              title: "League announcement",
              body: text,
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/fellowship`,
            },
            ...s.notifications,
          ],
        }));
      },

      tickLiveScoreboard: (sport) => {
        set((s) => {
          const cur = s.leagues[sport];
          const next = tickLiveScores(cur);
          // Don't spam activity every 15s — only note when something just settled
          const newlySettled = next.matchups.some(
            (m, i) => m.settled && !cur.matchups[i]?.settled,
          );
          return {
            leagues: patchLeague(s.leagues, sport, {
              ...next,
              activity: newlySettled
                ? [
                    {
                      id: `act-live-${Date.now()}`,
                      sport,
                      kind: "score" as const,
                      title: "Matchup settled",
                      body: `Week ${cur.currentWeek} result locked into standings.`,
                      at: new Date().toISOString(),
                      href: `/sport/${sport}/scoreboard`,
                    },
                    ...next.activity,
                  ].slice(0, 40)
                : next.activity,
            }),
          };
        });
      },

      pushActivity: (sport, item) => {
        set((s) => {
          const cur = s.leagues[sport];
          return {
            leagues: patchLeague(s.leagues, sport, {
              activity: [
                {
                  ...item,
                  id: `act-${Date.now()}`,
                  sport,
                  at: new Date().toISOString(),
                },
                ...cur.activity,
              ].slice(0, 40),
            }),
          };
        });
      },

      startLiveDraft: (sport) => {
        set((s) => {
          const L = s.leagues[sport];
          if (!L.joined) return s;
          const rounds = SLOT_TEMPLATES[sport].length;
          const teams = clearRosters(L.teams).map((t) => ({
            ...t,
            beaconTokens: BEACON_TOKEN_START,
            wins: 0,
            losses: 0,
            ties: 0,
            pointsFor: 0,
            pointsAgainst: 0,
          }));
          const freeAgents = allPlayers(sport).map((p) => p.id);
          const priorHuman = L.draft.humanSeatIds ?? [];
          const humanSeatIds = [
            ...new Set([
              ...priorHuman,
              ...(L.userTeamId ? [L.userTeamId] : []),
              ...teams.filter((t) => t.isUser).map((t) => t.id),
            ]),
          ];
          const draft = {
            ...emptyDraft(
              teams.map((t) => t.id),
              rounds,
            ),
            status: "live" as const,
            secondsLeft: emptyDraft([], rounds).secondsPerPick,
            humanSeatIds,
            paused: false,
          };
          const msg: ChatMessage = {
            id: `${sport}-draft-start-${Date.now()}`,
            sport,
            kind: "system",
            author: "Beacon Bot",
            teamId: null,
            text: "Live snake draft is open! Claim seats — CPU only fills unclaimed. One phone holds the clock.",
            at: new Date().toISOString(),
          };
          // Clear prior season scores so redraft is consistent
          const matchups = L.matchups.map((m) => ({
            ...m,
            complete: false,
            settled: false,
            liveProgress: 0,
            home: { ...m.home, points: 0, playerPoints: {} },
            away: { ...m.away, points: 0, playerPoints: {} },
          }));
          let next: League = {
            ...L,
            teams,
            freeAgents,
            draft,
            faAuctions: [],
            matchups,
            currentWeek: 1,
            phase: "draft",
            seasonYear: L.seasonYear || 2026,
            chat: [...L.chat.slice(-MAX_CHAT + 1), msg],
          };
          next = autoThroughCpu(next, sport, 3);
          return { leagues: patchLeague(s.leagues, sport, next) };
        });
      },

      draftTick: (sport) => {
        if (sport !== "nfl" && sport !== "cfb") return;
        if (!get().draftClockHost[sport]) return;
        set((s) => {
          let L = s.leagues[sport];
          if (L.draft.status !== "live") return s;
          if (L.draft.paused) return s;
          if (draftComplete(L.draft)) {
            return {
              leagues: patchLeague(s.leagues, sport, {
                draft: { ...L.draft, status: "complete", secondsLeft: 0 },
                phase: "regular",
              }),
            };
          }

          const left = L.draft.secondsLeft - 1;
          if (left > 0) {
            return {
              leagues: patchLeague(s.leagues, sport, {
                draft: { ...L.draft, secondsLeft: left },
              }),
            };
          }

          // Clock expired → auto-pick whoever is on clock (never skip without pick)
          const clock = onTheClockTeamId(L.draft);
          const team = L.teams.find((t) => t.id === clock);
          const fa = allPlayers(sport).filter((p) => L.freeAgents.includes(p.id));
          const pick = team ? cpuPickPlayer(fa, team.roster) : null;
          if (pick) {
            const res = applyDraftPick(L, sport, pick.id, true);
            if (res.error) {
              // Extend clock rather than orphaning a pick
              L = {
                ...L,
                draft: { ...L.draft, secondsLeft: L.draft.secondsPerPick },
              };
            } else {
              L = res.league;
            }
          } else {
            // No players left — end draft cleanly
            L = {
              ...L,
              phase: "regular",
              draft: {
                ...L.draft,
                status: "complete",
                secondsLeft: 0,
                pickIndex: L.draft.pickQueue.length,
              },
            };
          }
          L = autoThroughCpu(L, sport);
          return { leagues: patchLeague(s.leagues, sport, L) };
        });
      },

      makeDraftPick: (sport, playerId, opts) => {
        const L = get().leagues[sport];
        const clock = onTheClockTeamId(L.draft);
        const team = L.teams.find((t) => t.id === clock);
        if (!team?.isUser && !opts?.auto) {
          return { ok: false, error: "Not your pick" };
        }
        const res = applyDraftPick(L, sport, playerId, opts?.auto ?? false);
        if (res.error) return { ok: false, error: res.error };
        const next = autoThroughCpu(res.league, sport);
        set((s) => ({ leagues: patchLeague(s.leagues, sport, next) }));
        return { ok: true };
      },

      placeFaBid: (sport, playerId, amount) => {
        const L = get().leagues[sport];
        if (!L.joined || !L.userTeamId) {
          return { ok: false, error: "Join the league first" };
        }
        if (L.draft.status === "live") {
          return { ok: false, error: "Finish the draft first" };
        }
        if (L.lineupsLocked) {
          return { ok: false, error: "Lineups locked — waivers closed" };
        }
        const userTeam = L.teams.find((t) => t.id === L.userTeamId);
        if (!userTeam) return { ok: false, error: "No team" };
        if (!L.freeAgents.includes(playerId)) {
          return { ok: false, error: "Not a free agent" };
        }

        let auctions = [...L.faAuctions];
        let auction = auctions.find((a) => a.playerId === playerId && !a.resolved);
        if (!auction) {
          auction = openAuction(playerId);
          auctions.push(auction);
        }

        const existing = auction.bids.find((b) => b.teamId === userTeam.id);
        const reserved = reservedTokens(userTeam.id, auctions, playerId);
        const check = canBid(
          userTeam,
          amount,
          existing?.amount ?? 0,
          reserved,
        );
        if (!check.ok) return { ok: false, error: check.error };

        const bid = {
          id: `bid-${Date.now()}`,
          playerId,
          teamId: userTeam.id,
          amount,
          at: new Date().toISOString(),
        };
        const bids = [...auction.bids.filter((b) => b.teamId !== userTeam.id), bid];

        const players = allPlayers(sport);
        const player = players.find((p) => p.id === playerId);
        if (!player) return { ok: false, error: "Player missing from pool" };
        let high = winningBid(bids)?.amount ?? 0;
        for (const t of L.teams) {
          if (t.isUser) continue;
          const cpuReserved = reservedTokens(t.id, auctions, playerId);
          const free = t.beaconTokens - cpuReserved;
          if (free < 1) continue;
          const cpu = cpuBidAmount({ ...t, beaconTokens: free }, player, high);
          if (cpu == null) continue;
          bids.push({
            id: `bid-cpu-${t.id}-${Date.now()}`,
            playerId,
            teamId: t.id,
            amount: cpu,
            at: new Date().toISOString(),
          });
          high = Math.max(high, cpu);
        }

        auction = { ...auction, bids };
        auctions = auctions.map((a) =>
          a.playerId === playerId && !a.resolved ? auction! : a,
        );

        set((s) => ({
          leagues: patchLeague(s.leagues, sport, { faAuctions: auctions }),
        }));
        return { ok: true };
      },

      resolveFaAuction: (sport, playerId) => {
        const L = get().leagues[sport];
        if (L.lineupsLocked) {
          return { ok: false, error: "Lineups locked" };
        }
        const auction = L.faAuctions.find((a) => a.playerId === playerId && !a.resolved);
        if (!auction) return { ok: false, error: "No open auction" };
        const win = winningBid(auction.bids);
        if (!win) {
          set((s) => ({
            leagues: patchLeague(s.leagues, sport, {
              faAuctions: L.faAuctions.map((a) =>
                a.playerId === playerId
                  ? { ...a, resolved: true, winnerTeamId: null, winningAmount: null }
                  : a,
              ),
            }),
          }));
          return { ok: true };
        }

        const player = allPlayers(sport).find((p) => p.id === playerId);
        if (!player) return { ok: false, error: "Player missing" };

        const winnerTeam = L.teams.find((t) => t.id === win.teamId);
        if (!winnerTeam) return { ok: false, error: "Winner team missing" };
        if (winnerTeam.beaconTokens < win.amount) {
          return { ok: false, error: "Winner cannot afford bid" };
        }
        if (!canAssignPlayer(winnerTeam.roster, player)) {
          return {
            ok: false,
            error: "Winner has no open roster slot — free a spot first",
          };
        }
        const newRoster = tryAssignPlayerToRoster(winnerTeam.roster, player);
        if (!newRoster) {
          return { ok: false, error: "Could not place player on roster" };
        }

        const teams = L.teams.map((t) => {
          if (t.id !== win.teamId) return t;
          return {
            ...t,
            beaconTokens: t.beaconTokens - win.amount,
            roster: newRoster,
          };
        });
        const freeAgents = L.freeAgents.filter((id) => id !== playerId);
        const faAuctions = L.faAuctions.map((a) =>
          a.playerId === playerId
            ? {
                ...a,
                resolved: true,
                winnerTeamId: win.teamId,
                winningAmount: win.amount,
              }
            : a,
        );
        const winner = teams.find((t) => t.id === win.teamId);
        const msg: ChatMessage = {
          id: `${sport}-fa-${Date.now()}`,
          sport,
          kind: "system",
          author: "Beacon Bot",
          teamId: null,
          text: `${winner?.name ?? "A team"} claimed ${player.name} for ${win.amount} Beacon Tokens.`,
          at: new Date().toISOString(),
        };

        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            teams,
            freeAgents,
            faAuctions,
            chat: [...L.chat, msg].slice(-MAX_CHAT),
          }),
        }));
        return { ok: true };
      },

      postChat: (sport, text) => {
        const trimmed = text.trim().slice(0, 500);
        if (!trimmed) return;
        const L = get().leagues[sport];
        if (!L.joined) return;
        const display = get().profile.displayName;
        const msg: ChatMessage = {
          id: `${sport}-chat-${Date.now()}`,
          sport,
          kind: "chat",
          author: display,
          teamId: L.userTeamId,
          text: trimmed,
          at: new Date().toISOString(),
        };
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            chat: [...L.chat, msg].slice(-MAX_CHAT),
          }),
        }));
      },

      pinVerse: (sport, verseId) => {
        const verse = VERSES.find((v) => v.id === verseId);
        if (!verse) return;
        const L = get().leagues[sport];
        const display = get().profile.displayName;
        const msg: ChatMessage = {
          id: `${sport}-verse-${Date.now()}`,
          sport,
          kind: "verse",
          author: display,
          teamId: L.userTeamId,
          text: verse.text,
          verseRef: verse.ref,
          at: new Date().toISOString(),
        };
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            chat: [...L.chat, msg],
            pinnedVerseId: msg.id,
          }),
        }));
      },

      toggleWatchRsvp: (sport) => {
        const L = get().leagues[sport];
        if (!L.userTeamId) return;
        const going = !L.watchParty.rsvps[L.userTeamId];
        const rsvps = { ...L.watchParty.rsvps, [L.userTeamId]: going };
        const display = get().profile.displayName;
        const msg: ChatMessage = {
          id: `${sport}-rsvp-${Date.now()}`,
          sport,
          kind: "rsvp",
          author: display,
          teamId: L.userTeamId,
          text: going
            ? "RSVP’d YES — see you after service for the watch party!"
            : "Updated RSVP — can’t make the watch party this week.",
          at: new Date().toISOString(),
        };
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            watchParty: { ...L.watchParty, rsvps },
            chat: [...L.chat, msg],
          }),
        }));
      },

      applyOptimalLineup: (sport) => {
        const L = get().leagues[sport];
        if (!L.userTeamId) return { ok: false, error: "Join first" };
        if (L.lineupsLocked) return { ok: false, error: "Lineups are locked" };
        const team = L.teams.find((t) => t.id === L.userTeamId);
        if (!team) return { ok: false, error: "No team" };
        const opt = optimizedLineup(team, playerMap(sport), L.currentWeek);
        const roster = applyOptimizedRoster(team, opt);
        const teams = L.teams.map((t) =>
          t.id === team.id ? { ...t, roster } : t,
        );
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, { teams }),
          notifications: [
            {
              id: `n-lineup-${Date.now()}`,
              sport,
              title: "Lineup optimized",
              body: "Start/sit coach applied your best projected lineup.",
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/coach`,
            },
            ...s.notifications,
          ],
        }));
        return { ok: true };
      },

      swapRosterSlots: (sport, slotA, slotB) => {
        const L = get().leagues[sport];
        if (!L.userTeamId) return { ok: false, error: "Join first" };
        if (L.lineupsLocked) return { ok: false, error: "Lineups are locked" };
        const team = L.teams.find((t) => t.id === L.userTeamId);
        if (!team) return { ok: false, error: "No team" };
        const players = playerMap(sport);
        const check = canSwapRosterSlots(team.roster, slotA, slotB, players);
        if (!check.ok) return { ok: false, error: check.error };
        const roster = team.roster.map((s) => ({ ...s }));
        const a = roster[slotA]!;
        const b = roster[slotB]!;
        roster[slotA] = { ...a, playerId: b.playerId };
        roster[slotB] = { ...b, playerId: a.playerId };
        const teams = L.teams.map((t) =>
          t.id === team.id ? { ...t, roster } : t,
        );
        set((s) => ({ leagues: patchLeague(s.leagues, sport, { teams }) }));
        return { ok: true };
      },

      proposeTrade: (sport, toTeamId, offerPlayerIds, requestPlayerIds, note) => {
        const L = get().leagues[sport];
        if (!L.userTeamId) return { ok: false, error: "Join first" };
        if (L.lineupsLocked) return { ok: false, error: "Lineups locked" };
        if (toTeamId === L.userTeamId) {
          return { ok: false, error: "Pick another team" };
        }
        if (offerPlayerIds.length === 0 && requestPlayerIds.length === 0) {
          return { ok: false, error: "Add players to the trade" };
        }
        const from = L.teams.find((t) => t.id === L.userTeamId);
        const to = L.teams.find((t) => t.id === toTeamId);
        if (!from || !to) return { ok: false, error: "Teams missing" };
        for (const id of offerPlayerIds) {
          if (!from.roster.some((s) => s.playerId === id)) {
            return { ok: false, error: "You don't own all offered players" };
          }
        }
        for (const id of requestPlayerIds) {
          if (!to.roster.some((s) => s.playerId === id)) {
            return { ok: false, error: "Other team doesn't own requested players" };
          }
        }
        const trade: TradeOffer = {
          id: `trade-${Date.now()}`,
          sport,
          fromTeamId: L.userTeamId,
          toTeamId,
          offerPlayerIds,
          requestPlayerIds,
          status: "pending",
          at: new Date().toISOString(),
          note,
        };
        const toTeam = L.teams.find((t) => t.id === toTeamId);
        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            trades: [trade, ...L.trades],
          }),
          notifications: [
            {
              id: `n-trade-${trade.id}`,
              sport,
              title: "Trade proposed",
              body: `You offered a trade to ${toTeam?.name ?? "a team"}.`,
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/trades`,
            },
            ...s.notifications,
          ],
        }));
        return { ok: true };
      },

      respondTrade: (sport, tradeId, accept) => {
        const L = get().leagues[sport];
        if (L.lineupsLocked && accept) {
          return { ok: false, error: "Lineups locked" };
        }
        const trade = L.trades.find((t) => t.id === tradeId);
        if (!trade || trade.status !== "pending") {
          return { ok: false, error: "Trade not found" };
        }
        if (!accept) {
          set((s) => ({
            leagues: patchLeague(s.leagues, sport, {
              trades: L.trades.map((t) =>
                t.id === tradeId
                  ? {
                      ...t,
                      status:
                        t.fromTeamId === L.userTeamId
                          ? ("cancelled" as const)
                          : ("rejected" as const),
                    }
                  : t,
              ),
            }),
          }));
          return { ok: true };
        }

        const from = L.teams.find((t) => t.id === trade.fromTeamId);
        const to = L.teams.find((t) => t.id === trade.toTeamId);
        if (!from || !to) return { ok: false, error: "Teams missing" };
        // Re-validate ownership at accept
        for (const id of trade.offerPlayerIds) {
          if (!from.roster.some((s) => s.playerId === id)) {
            return { ok: false, error: "Offer players no longer available" };
          }
        }
        for (const id of trade.requestPlayerIds) {
          if (!to.roster.some((s) => s.playerId === id)) {
            return { ok: false, error: "Request players no longer available" };
          }
        }

        const moved = movePlayersBetweenTeams(
          from,
          to,
          trade.offerPlayerIds,
          trade.requestPlayerIds,
          playerMap(sport),
        );
        if (!moved) {
          return {
            ok: false,
            error: "Could not move players (open slots / positions)",
          };
        }

        const teams = L.teams.map((t) => {
          if (t.id === moved.from.id) return moved.from;
          if (t.id === moved.to.id) return moved.to;
          return t;
        });

        set((s) => ({
          leagues: patchLeague(s.leagues, sport, {
            teams,
            trades: L.trades.map((t) =>
              t.id === tradeId ? { ...t, status: "accepted" as const } : t,
            ),
            chat: [
              ...L.chat,
              {
                id: `sys-trade-${tradeId}`,
                sport,
                kind: "system" as const,
                author: "Beacon Bot",
                teamId: null,
                text: `Trade completed between ${from.name} and ${to.name}. Fellowship first!`,
                at: new Date().toISOString(),
              },
            ],
          }),
          notifications: [
            {
              id: `n-trade-done-${tradeId}`,
              sport,
              title: "Trade completed",
              body: `${from.name} ⇄ ${to.name}`,
              at: new Date().toISOString(),
              read: false,
              href: `/sport/${sport}/trades`,
            },
            ...s.notifications,
          ],
        }));
        return { ok: true };
      },

      markNotificationRead: (id) => {
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        }));
      },

      markAllNotificationsRead: () => {
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        }));
      },

      pushNotification: (n) => {
        const href = safeInternalHref(n.href);
        set((s) => ({
          notifications: [
            {
              ...n,
              href,
              id: `n-${Date.now()}`,
              at: new Date().toISOString(),
              read: false,
            },
            ...s.notifications,
          ].slice(0, MAX_NOTIFICATIONS),
        }));
      },
    }),
    {
      name: APP.persistKey,
      version: APP.version,
      migrate: (persisted, fromVersion) => {
        // Additive-friendly: keep as much as possible; only hard-reset from ancient versions
        if (!persisted || typeof persisted !== "object") return initial();
        const p = persisted as Partial<FantasyState>;
        if (fromVersion < 7) {
          // Pre-HR-derby eras: full reseed
          return initial();
        }
        const base = initial();
        const merged: FantasyState = {
          ...base,
          ...p,
          version: APP.version,
          leagues: p.leagues ?? base.leagues,
          hrDerby: p.hrDerby ?? base.hrDerby,
          profile: p.profile ?? base.profile,
          notifications: (p.notifications ?? base.notifications).slice(
            0,
            MAX_NOTIFICATIONS,
          ),
          trophies: p.trophies ?? base.trophies,
          lastSport: p.lastSport ?? null,
          draftClockHost: {
            nfl: true,
            cfb: true,
            ...(p.draftClockHost ?? {}),
          },
        };
        // v10: football seasons open undrafted for Sept 2026; keep HR derby + profile
        if (fromVersion < 10) {
          const keepJoinedNfl = Boolean(merged.leagues.nfl?.joined);
          const keepJoinedCfb = Boolean(merged.leagues.cfb?.joined);
          merged.leagues = {
            ...merged.leagues,
            nfl: {
              ...createLeague("nfl", keepJoinedNfl, { mode: "preseason" }),
              joined: keepJoinedNfl,
            },
            cfb: {
              ...createLeague("cfb", keepJoinedCfb, { mode: "preseason" }),
              joined: keepJoinedCfb,
            },
          };
          if (keepJoinedNfl) {
            const display = merged.profile.displayName;
            merged.leagues.nfl = {
              ...merged.leagues.nfl,
              teams: merged.leagues.nfl.teams.map((t) =>
                t.isUser ? { ...t, ownerName: display } : t,
              ),
              userTeamId:
                merged.leagues.nfl.teams.find((t) => t.isUser)?.id ?? null,
            };
          }
          if (keepJoinedCfb) {
            const display = merged.profile.displayName;
            merged.leagues.cfb = {
              ...merged.leagues.cfb,
              teams: merged.leagues.cfb.teams.map((t) =>
                t.isUser ? { ...t, ownerName: display } : t,
              ),
              userTeamId:
                merged.leagues.cfb.teams.find((t) => t.isUser)?.id ?? null,
            };
          }
          merged.trophies = seedTrophies();
        }
        // Ensure seasonYear/phase exist on older league blobs
        for (const sport of ["nfl", "cfb", "mlb"] as const) {
          const L = merged.leagues[sport];
          if (!L) continue;
          if (typeof L.seasonYear !== "number") {
            L.seasonYear = 2026;
          }
          if (!L.phase) {
            L.phase =
              L.draft?.status === "live"
                ? "draft"
                : L.draft?.status === "complete"
                  ? "regular"
                  : "preseason";
          }
          if (sport === "nfl" || sport === "cfb") {
            L.draft = normalizeDraft(L.draft, L.userTeamId);
          }
        }
        return merged;
      },
    },
  ),
);

export function selectLeague(sport: SportId) {
  return (s: FantasyStore) => s.leagues[sport];
}

// silence unused helper in some trees
void availablePlayers;
