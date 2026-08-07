/**
 * 2026 Beacon League football calendar — kickoff windows for NFL & CFB.
 * Pure date math (no network). Commissioner can sync currentWeek from this.
 */

export const NFL_2026 = {
  seasonYear: 2026,
  /** Thu Sep 10, 2026 — Week 1 after Labor Day (Mon Sep 7). */
  week1StartUtc: Date.UTC(2026, 8, 10, 17, 0, 0),
  totalWeeks: 17,
  playoffWeekStart: 15,
  kickoffLabel: "Thu Sep 10, 2026",
  draftNightHint: "Sun Aug 30 · after service · fellowship hall",
  lockHint: "Lineups lock Sunday 1:00 PM ET (demo)",
} as const;

export const CFB_2026 = {
  seasonYear: 2026,
  /** Sat Aug 29, 2026 — typical Week 1 Saturday. */
  week1StartUtc: Date.UTC(2026, 7, 29, 16, 0, 0),
  totalWeeks: 14,
  playoffWeekStart: 13,
  kickoffLabel: "Sat Aug 29, 2026",
  draftNightHint: "Wed Aug 26 · fellowship hall",
  lockHint: "Lineups lock Saturday 12:00 PM ET (demo)",
} as const;

export type FootballCalendar = typeof NFL_2026 | typeof CFB_2026;

export type SeasonPhase = "preseason" | "draft" | "regular" | "playoffs";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Map a wall-clock date to a 1-based season week (clamped). Before kickoff → 1. */
export function weekForDate(
  calendar: FootballCalendar,
  now: Date = new Date(),
): number {
  const elapsed = now.getTime() - calendar.week1StartUtc;
  if (elapsed < 0) return 1;
  const week = Math.floor(elapsed / WEEK_MS) + 1;
  return Math.min(calendar.totalWeeks, Math.max(1, week));
}

/** Calendar phase ignoring draft state — draft overrides in league.phase. */
export function calendarPhase(
  calendar: FootballCalendar,
  now: Date = new Date(),
): Exclude<SeasonPhase, "draft"> {
  if (now.getTime() < calendar.week1StartUtc) return "preseason";
  const week = weekForDate(calendar, now);
  if (week >= calendar.playoffWeekStart) return "playoffs";
  return "regular";
}

export function daysUntilKickoff(
  calendar: FootballCalendar,
  now: Date = new Date(),
): number {
  const ms = calendar.week1StartUtc - now.getTime();
  if (ms <= 0) return 0;
  return Math.ceil(ms / (24 * 60 * 60 * 1000));
}

export function footballCalendar(
  sport: "nfl" | "cfb",
): FootballCalendar {
  return sport === "nfl" ? NFL_2026 : CFB_2026;
}

/** Human countdown for hub / commissioner. */
export function kickoffBlurb(
  sport: "nfl" | "cfb",
  now: Date = new Date(),
): string {
  const cal = footballCalendar(sport);
  const days = daysUntilKickoff(cal, now);
  if (days > 0) {
    return `${days} day${days === 1 ? "" : "s"} until Week 1 (${cal.kickoffLabel})`;
  }
  const week = weekForDate(cal, now);
  return `Season live · Week ${week} of ${cal.totalWeeks}`;
}
