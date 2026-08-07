/**
 * Beacon League 3D digital twin — pure mapping from league state → scene props.
 * Keeps Three/R3F out of domain math so we can unit-test the twin without WebGL.
 */
import type { HrDerbyState, HrSideId } from "./hr-derby";
import type { League, StandingRow } from "./types";
import { computeStandings } from "./logic";

export type TwinFocus = "hr" | "nfl" | "cfb" | "mlb";

export interface TwinSidePillar {
  id: HrSideId;
  label: string;
  /** Season HR total driving tower height */
  seasonHrs: number;
  /** Current week HR total (0 if unlocked / unscored) */
  weekHrs: number;
  weekWins: number;
  pickCount: number;
  picksNeeded: number;
  ready: boolean;
}

export interface TwinStandingPad {
  place: number;
  teamId: string;
  name: string;
  ownerName: string;
  wins: number;
  losses: number;
  /** 0–1 normalized strength for pad glow / height */
  strength: number;
  inPlayoffs: boolean;
}

export interface TwinSceneState {
  focus: TwinFocus;
  title: string;
  subtitle: string;
  week: number;
  totalWeeks: number;
  /** 0–1 beacon lamp intensity from league pulse */
  beaconIntensity: number;
  /** How "alive" the twin feels (joined + activity) */
  pulse: number;
  sides: TwinSidePillar[];
  /** Optional classic-league pads when focus is a Yahoo-style sport */
  pads: TwinStandingPad[];
  leaderId: HrSideId | "tie" | null;
  locked: boolean;
  sourceLabel: string;
}

const MAX_SEASON_HR_SCALE = 36;
const MAX_WEEK_HR_SCALE = 12;

export function clamp01(n: number): number {
  if (Number.isNaN(n) || !Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

/** Map raw HR count to a tower height in world units (1.2 … 6). */
export function hrTowerHeight(seasonHrs: number, maxScale = MAX_SEASON_HR_SCALE): number {
  const t = clamp01(seasonHrs / maxScale);
  return 1.2 + t * 4.8;
}

/** Map week HRs to bomb-orbit radius / count hint. */
export function weekBombScale(weekHrs: number, maxScale = MAX_WEEK_HR_SCALE): number {
  return clamp01(weekHrs / maxScale);
}

function standingStrength(rows: StandingRow[], row: StandingRow): number {
  if (rows.length === 0) return 0;
  const best = rows[0]!;
  const bestScore = best.team.wins * 2 + best.team.pointsFor / 100;
  const score = row.team.wins * 2 + row.team.pointsFor / 100;
  if (bestScore <= 0) return clamp01(1 - (row.place - 1) / Math.max(1, rows.length - 1));
  return clamp01(score / bestScore);
}

export function padsFromLeague(league: League): TwinStandingPad[] {
  const rows = computeStandings(league);
  return rows.map((row) => ({
    place: row.place,
    teamId: row.team.id,
    name: row.team.name,
    ownerName: row.team.ownerName,
    wins: row.team.wins,
    losses: row.team.losses,
    strength: standingStrength(rows, row),
    inPlayoffs: row.inPlayoffs,
  }));
}

function hrLeader(season: HrDerbyState["season"]): HrSideId | "tie" | null {
  if (season.chadHrs === 0 && season.johnHrs === 0 && season.chadWins === 0 && season.johnWins === 0) {
    return null;
  }
  if (season.chadWins !== season.johnWins) {
    return season.chadWins > season.johnWins ? "chad" : "john";
  }
  if (season.chadHrs === season.johnHrs) return "tie";
  return season.chadHrs > season.johnHrs ? "chad" : "john";
}

export function buildHrTwin(hr: HrDerbyState): TwinSceneState {
  const week = hr.currentWeek;
  const result = hr.resultsByWeek[week];
  const picksNeeded = hr.picksPerWeek;

  const sides: TwinSidePillar[] = (["chad", "john"] as const).map((id) => {
    const side = hr.sides[id];
    const picks = side.picksByWeek[week] ?? [];
    const weekHrs =
      id === "chad" ? (result?.chadTotal ?? 0) : (result?.johnTotal ?? 0);
    const seasonHrs = id === "chad" ? hr.season.chadHrs : hr.season.johnHrs;
    const weekWins = id === "chad" ? hr.season.chadWins : hr.season.johnWins;
    return {
      id,
      label: side.displayName,
      seasonHrs,
      weekHrs,
      weekWins,
      pickCount: picks.length,
      picksNeeded,
      ready: picks.length >= picksNeeded,
    };
  });

  const totalSeasonHrs = hr.season.chadHrs + hr.season.johnHrs;
  const bothReady = sides.every((s) => s.ready);
  const locked = Boolean(result?.locked);
  const joinedPulse = hr.joined ? 0.35 : 0.1;
  const activityPulse = clamp01(totalSeasonHrs / 24) * 0.45;
  const readyPulse = bothReady ? 0.15 : 0;
  const pulse = clamp01(joinedPulse + activityPulse + readyPulse);

  const source =
    result?.source === "live"
      ? "Live MLB"
      : result?.source === "sim"
        ? "Offline sim"
        : result?.source === "mixed" || result?.source === "partial"
          ? "Mixed live"
          : hr.joined
            ? "Waiting on picks"
            : "Lobby";

  return {
    focus: "hr",
    title: "Home Run Twin",
    subtitle: `Week ${week} · Chad vs John digital twin`,
    week,
    totalWeeks: hr.totalWeeks,
    beaconIntensity: clamp01(0.25 + pulse * 0.75 + (locked ? 0.1 : 0)),
    pulse,
    sides,
    pads: [],
    leaderId: hrLeader(hr.season),
    locked,
    sourceLabel: source,
  };
}

export function buildSportTwin(
  focus: Exclude<TwinFocus, "hr">,
  league: League,
  label: string,
): TwinSceneState {
  const pads = padsFromLeague(league);
  const leader = pads[0];
  const avgStrength =
    pads.length === 0
      ? 0
      : pads.reduce((s, p) => s + p.strength, 0) / pads.length;

  return {
    focus,
    title: `${label} Twin`,
    subtitle: `Week ${league.currentWeek} · standings mirrored in 3D`,
    week: league.currentWeek,
    totalWeeks: league.totalWeeks,
    beaconIntensity: clamp01(
      0.2 + (league.joined ? 0.35 : 0.1) + avgStrength * 0.4,
    ),
    pulse: clamp01((league.joined ? 0.4 : 0.15) + avgStrength * 0.5),
    sides: [],
    pads,
    leaderId: null,
    locked: league.lineupsLocked,
    sourceLabel: leader
      ? `Leading: ${leader.name}`
      : league.joined
        ? "League live"
        : "Not joined",
  };
}

/** Convenience: prefer HR twin (must-have), fall back to sport pads. */
export function buildBeaconTwin(input: {
  focus: TwinFocus;
  hr: HrDerbyState;
  leagues: Partial<Record<"nfl" | "cfb" | "mlb", League>>;
  sportLabels: Partial<Record<"nfl" | "cfb" | "mlb", string>>;
}): TwinSceneState {
  if (input.focus === "hr") {
    return buildHrTwin(input.hr);
  }
  const league = input.leagues[input.focus];
  const label = input.sportLabels[input.focus] ?? input.focus.toUpperCase();
  if (!league) {
    return {
      focus: input.focus,
      title: `${label} Twin`,
      subtitle: "No league data yet",
      week: 1,
      totalWeeks: 1,
      beaconIntensity: 0.2,
      pulse: 0.1,
      sides: [],
      pads: [],
      leaderId: null,
      locked: false,
      sourceLabel: "Empty",
    };
  }
  return buildSportTwin(input.focus, league, label);
}
