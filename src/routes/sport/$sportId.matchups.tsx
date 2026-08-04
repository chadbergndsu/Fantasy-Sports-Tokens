import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings, weekMatchups } from "@/lib/fantasy/logic";
import { playerMap } from "@/lib/fantasy/seed";
import { formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/matchups")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: MatchupsPage,
});

function MatchupsPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const [week, setWeek] = useState(league.currentWeek);
  const [openId, setOpenId] = useState<string | null>(null);
  const standings = computeStandings(league);
  const matchups = weekMatchups(league, week);
  const meta = SPORTS[sport];
  const path = `/sport/${sport}/matchups`;
  const players = playerMap(sport);

  if (!isSportId(sportId)) return null;

  return (
    <AppShell title="Matchups" subtitle={`${meta.emoji} Scoreboard + box scores`}>
      <LeagueNav sport={sport} path={path} />

      <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl comic-border bg-cream p-2">
        <Button
          size="sm"
          variant="secondary"
          type="button"
          disabled={week <= 1}
          onClick={() => setWeek((w) => Math.max(1, w - 1))}
        >
          Prev
        </Button>
        <p className="font-display text-sm font-bold">
          Week {week}
          {week === league.currentWeek
            ? " · current"
            : week < league.currentWeek
              ? " · final"
              : " · upcoming"}
        </p>
        <Button
          size="sm"
          variant="secondary"
          type="button"
          disabled={week >= league.totalWeeks}
          onClick={() => setWeek((w) => Math.min(league.totalWeeks, w + 1))}
        >
          Next
        </Button>
      </div>

      <div className="space-y-3">
        {matchups.map((m) => {
          const home = league.teams.find((t) => t.id === m.home.teamId)!;
          const away = league.teams.find((t) => t.id === m.away.teamId)!;
          const hp = standings.find((r) => r.team.id === home.id)!;
          const ap = standings.find((r) => r.team.id === away.id)!;
          const open = openId === m.id;
          return (
            <div key={m.id} className="rounded-3xl comic-border comic-shadow bg-white p-4">
              <div className="flex items-center gap-3">
                <RankAvatar
                  place={hp.place}
                  rankTier={hp.rankTier}
                  hue={home.avatarHue}
                  name={home.name}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{home.name}</p>
                </div>
                <p className="font-display text-xl font-bold">{formatPoints(m.home.points)}</p>
              </div>
              <div className="my-2 border-t-2 border-dashed border-ink/20" />
              <div className="flex items-center gap-3">
                <RankAvatar
                  place={ap.place}
                  rankTier={ap.rankTier}
                  hue={away.avatarHue}
                  name={away.name}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{away.name}</p>
                </div>
                <p className="font-display text-xl font-bold">{formatPoints(m.away.points)}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="mt-3 w-full"
                type="button"
                onClick={() => setOpenId(open ? null : m.id)}
              >
                {open ? "Hide box score" : "Box score"}
              </Button>
              {open && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {[
                    { team: home, pts: m.home.playerPoints },
                    { team: away, pts: m.away.playerPoints },
                  ].map(({ team, pts }) => (
                    <div key={team.id} className="rounded-2xl bg-cream p-2">
                      <p className="mb-1 text-xs font-bold uppercase text-ink-muted">
                        {team.name}
                      </p>
                      <ul className="space-y-1">
                        {team.roster
                          .filter((s) => s.slot !== "BN" && s.playerId)
                          .map((s) => {
                            const p = s.playerId ? players.get(s.playerId) : null;
                            const score = s.playerId ? (pts[s.playerId] ?? 0) : 0;
                            return (
                              <li
                                key={`${team.id}-${s.slot}-${s.playerId}`}
                                className="flex justify-between text-xs font-bold"
                              >
                                <span>
                                  {s.slot} {p?.name ?? "—"}
                                  {p?.injury ? (
                                    <span className="text-coral"> ({p.injury})</span>
                                  ) : null}
                                </span>
                                <span className="tabular-nums">{formatPoints(score)}</span>
                              </li>
                            );
                          })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
