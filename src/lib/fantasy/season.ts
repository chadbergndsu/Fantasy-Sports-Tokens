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
  /** Minutes after local Sunday midnight (ET approximated as UTC-4/-5) — use UTC Sunday 17:00 = 1pm ET EDT */
  weeklyLockUtcDow: 0, // Sunday
  weeklyLockUtcHour: 17,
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
  weeklyLockUtcDow: 6, // Saturday
  weeklyLockUtcHour: 16,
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

/**
 * Next weekly lineup lock instant for the current season week.
 * Uses calendar week1 + (week-1)*7d, then advances to that week's lock DOW/hour.
 */
export function lineupLockAt(
  calendar: FootballCalendar,
  week: number,
): Date {
  const w = Math.max(1, Math.min(week, calendar.totalWeeks));
  const weekStart = calendar.week1StartUtc + (w - 1) * WEEK_MS;
  const d = new Date(weekStart);
  // Walk forward up to 7 days to hit lock weekday
  for (let i = 0; i < 8; i++) {
    const cand = new Date(weekStart + i * 24 * 60 * 60 * 1000);
    if (cand.getUTCDay() === calendar.weeklyLockUtcDow) {
      cand.setUTCHours(calendar.weeklyLockUtcHour, 0, 0, 0);
      if (cand.getTime() < weekStart) {
        cand.setUTCDate(cand.getUTCDate() + 7);
      }
      return cand;
    }
  }
  d.setUTCHours(calendar.weeklyLockUtcHour, 0, 0, 0);
  return d;
}

/** True once the weekly lock instant has passed for this week. */
export function shouldAutoLockLineups(
  sport: "nfl" | "cfb",
  week: number,
  now: Date = new Date(),
): boolean {
  const cal = footballCalendar(sport);
  if (now.getTime() < cal.week1StartUtc) return false;
  return now.getTime() >= lineupLockAt(cal, week).getTime();
}

export function lockCountdownBlurb(
  sport: "nfl" | "cfb",
  week: number,
  now: Date = new Date(),
): string {
  const cal = footballCalendar(sport);
  const at = lineupLockAt(cal, week);
  const ms = at.getTime() - now.getTime();
  if (ms <= 0) return `Lineups should be locked (Week ${week})`;
  const hrs = Math.ceil(ms / (60 * 60 * 1000));
  if (hrs < 48) return `Locks in ~${hrs}h · ${cal.lockHint}`;
  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  return `Locks in ~${days}d · ${cal.lockHint}`;
}
