import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings } from "@/lib/fantasy/logic";
import { computePowerRanks } from "@/lib/fantasy/coach";
import { formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/power")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: PowerPage,
});

function PowerPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const ranks = computePowerRanks(league);
  const standings = computeStandings(league);
  const path = `/sport/${sport}/power`;
  const meta = SPORTS[sport];

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Power ranks"
      subtitle={`${meta.emoji} Form guide · not just win-loss`}
    >
      <LeagueNav sport={sport} path={path} />
      <ol className="space-y-2">
        {ranks.map((row) => {
          const place = standings.find((s) => s.team.id === row.team.id)!;
          return (
            <li
              key={row.team.id}
              className="flex items-center gap-3 rounded-3xl comic-border comic-shadow bg-white p-3"
            >
              <span className="font-display text-2xl font-bold text-coral w-8">
                {row.rank}
              </span>
              <RankAvatar
                place={place.place}
                rankTier={place.rankTier}
                hue={row.team.avatarHue}
                name={row.team.name}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <Link
                  to="/sport/$sportId/teams/$teamId"
                  params={{ sportId: sport, teamId: row.team.id }}
                  className="truncate text-sm font-bold underline-offset-2 hover:underline"
                >
                  {row.team.name}
                </Link>
                <p className="text-xs font-semibold text-ink-muted">{row.blurb}</p>
              </div>
              <span className="font-display font-bold tabular-nums">
                {formatPoints(row.score, 0)}
              </span>
            </li>
          );
        })}
      </ol>
    </AppShell>
  );
}
