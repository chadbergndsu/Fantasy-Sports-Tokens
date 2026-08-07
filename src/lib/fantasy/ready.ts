/**
 * Season kickoff readiness — pure checklist for NFL/CFB fellowship prep.
 */
import type { League } from "./types";
import {
  daysUntilKickoff,
  footballCalendar,
  kickoffBlurb,
} from "./season";

export type ReadyItem = {
  id: string;
  label: string;
  done: boolean;
  hint: string;
};

export function footballSeasonReady(
  league: League,
  now: Date = new Date(),
): { items: ReadyItem[]; score: number; blurb: string } {
  if (league.sport !== "nfl" && league.sport !== "cfb") {
    return { items: [], score: 0, blurb: "Football only" };
  }
  const cal = footballCalendar(league.sport);
  const namedManagers = league.teams.filter(
    (t) => t.ownerName && t.ownerName !== "You" && !t.ownerName.startsWith("Manager"),
  ).length;
  const drafted = league.draft.status === "complete";
  const drafting = league.draft.status === "live";
  const undrafted = league.phase === "preseason" || league.draft.status === "idle";
  const days = daysUntilKickoff(cal, now);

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
      hint: `${namedManagers}/10 named — edit on Ready / Commish`,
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
  ];

  const doneCount = items.filter((i) => i.done).length;
  const score = Math.round((doneCount / items.length) * 100);
  return {
    items,
    score,
    blurb: kickoffBlurb(league.sport, now),
  };
}
