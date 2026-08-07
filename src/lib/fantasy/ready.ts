/**
 * Season kickoff readiness — pure checklist for NFL/CFB fellowship prep.
 */
import type { League, Team } from "./types";
import {
  daysUntilKickoff,
  footballCalendar,
  kickoffBlurb,
} from "./season";
import { SEED_OWNER_NAMES } from "./seed";

export type ReadyItem = {
  id: string;
  label: string;
  done: boolean;
  hint: string;
};

const SEED_OWNERS = new Set<string>(SEED_OWNER_NAMES);

/** Manager names that count as customized for draft night. */
export function isCustomManagerName(name: string): boolean {
  const n = name.trim();
  if (!n) return false;
  if (n === "You" || n.startsWith("Manager")) return false;
  if (SEED_OWNERS.has(n)) return false;
  return true;
}

export function countNamedManagers(teams: Team[]): number {
  return teams.filter((t) => isCustomManagerName(t.ownerName)).length;
}

/** Empty starter slots across all teams (BN ignored). */
export function countEmptyStarters(teams: Team[]): number {
  let n = 0;
  for (const t of teams) {
    for (const s of t.roster) {
      if (s.slot !== "BN" && !s.playerId) n += 1;
    }
  }
  return n;
}

export function footballSeasonReady(
  league: League,
  now: Date = new Date(),
): { items: ReadyItem[]; score: number; blurb: string } {
  if (league.sport !== "nfl" && league.sport !== "cfb") {
    return { items: [], score: 0, blurb: "Football only" };
  }
  const cal = footballCalendar(league.sport);
  const namedManagers = countNamedManagers(league.teams);
  const drafted = league.draft.status === "complete";
  const drafting = league.draft.status === "live";
  const undrafted = league.phase === "preseason" || league.draft.status === "idle";
  const days = daysUntilKickoff(cal, now);
  const emptyStarters = drafted ? countEmptyStarters(league.teams) : 0;

  const items: ReadyItem[] = [
    {
      id: "joined",
      label: "League joined",
      done: league.joined,
      hint: `Code ${league.code}`,
    },
    {
      id: "managers",
      label: "Managers named (8+ seats)",
      done: namedManagers >= 8,
      hint: `${namedManagers}/10 named — replace seed demo names on Ready`,
    },
    {
      id: "draft",
      label: drafted
        ? "Draft complete"
        : drafting
          ? "Draft in progress"
          : "Draft not started",
      done: drafted,
      hint: undrafted
        ? "Open Draft when fellowship hall is ready"
        : drafting
          ? "Finish the snake draft"
          : "Rosters locked from draft",
    },
    {
      id: "week1",
      label: "On Week 1",
      done: league.currentWeek === 1 || days === 0,
      hint:
        league.currentWeek === 1
          ? "Calendar aligned"
          : `Currently week ${league.currentWeek} — sync from Commish`,
    },
    {
      id: "lineups",
      label: drafted ? "Lineups unlocked for Week 1" : "Lineups after draft",
      done: drafted && !league.lineupsLocked,
      hint: drafted
        ? league.lineupsLocked
          ? "Unlock so managers can set starters"
          : "Managers can set starters"
        : "Complete draft first",
    },
    {
      id: "starters",
      label: drafted ? "Starter slots filled" : "Starters after draft",
      done: drafted && emptyStarters === 0,
      hint: drafted
        ? emptyStarters === 0
          ? "All starter slots have players"
          : `${emptyStarters} empty starter slot(s) — open Roster`
        : "Complete draft first",
    },
  ];

  const doneCount = items.filter((i) => i.done).length;
  const score = Math.round((doneCount / items.length) * 100);
  return {
    items,
    score,
    blurb: kickoffBlurb(league.sport, now),
  };
}
