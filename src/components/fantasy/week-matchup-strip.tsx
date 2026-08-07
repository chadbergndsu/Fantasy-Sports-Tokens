import { Link } from "@tanstack/react-router";
import type { League, SportId } from "@/lib/fantasy/types";
import { weekMatchups } from "@/lib/fantasy/logic";
import { cn } from "@/lib/utils";

/** Compact Week N H2H strip for Ready / home after draft. */
export function WeekMatchupStrip({
  sport,
  league,
  week,
}: {
  sport: SportId;
  league: League;
  week: number;
}) {
  const teams = new Map(league.teams.map((t) => [t.id, t]));
  const matchups = weekMatchups(league, week);
  if (matchups.length === 0) return null;

  return (
    <div className="rounded-3xl comic-border comic-shadow bg-cream p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-display text-sm font-bold">Week {week} matchups</p>
        <Link
          to="/sport/$sportId/matchups"
          params={{ sportId: sport }}
          className="text-xs font-bold text-coral underline"
        >
          Full board
        </Link>
      </div>
      <ul className="space-y-2">
        {matchups.map((m) => {
          const home = teams.get(m.home.teamId);
          const away = teams.get(m.away.teamId);
          return (
            <li
              key={m.id}
              className={cn(
                "flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-bold",
                m.complete && "opacity-70",
              )}
            >
              <span className="min-w-0 truncate">
                {away?.ownerName ?? "Away"} vs {home?.ownerName ?? "Home"}
              </span>
              <span className="shrink-0 tabular-nums text-ink-muted">
                {m.away.points.toFixed(1)}–{m.home.points.toFixed(1)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
