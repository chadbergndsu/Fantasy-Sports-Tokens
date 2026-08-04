import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings } from "@/lib/fantasy/logic";
import { computeWeeklyAwards } from "@/lib/fantasy/live";
import { formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/awards")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: AwardsPage,
});

function AwardsPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const path = `/sport/${sport}/awards`;
  const meta = SPORTS[sport];
  const standings = computeStandings(league);

  // Awards for last completed week + current
  const weeks = Array.from(
    new Set(
      league.matchups
        .filter((m) => m.week <= league.currentWeek)
        .map((m) => m.week),
    ),
  )
    .sort((a, b) => b - a)
    .slice(0, 6);

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Weekly awards"
      subtitle={`${meta.emoji} High score · nail-biter · blowout · bench boss`}
    >
      <LeagueNav sport={sport} path={path} />

      <div className="space-y-5">
        {weeks.map((week) => {
          const a = computeWeeklyAwards(league, week);
          if (!a) return null;
          const high = league.teams.find((t) => t.id === a.highScoreTeamId)!;
          const bench = league.teams.find((t) => t.id === a.benchBossTeamId)!;
          const highPlace = standings.find((s) => s.team.id === high.id)!;
          const benchPlace = standings.find((s) => s.team.id === bench.id)!;
          return (
            <section
              key={week}
              className="rounded-3xl comic-border comic-shadow bg-cream p-4"
            >
              <h2 className="font-display text-lg font-bold">Week {week}</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <AwardCard
                  emoji="🔥"
                  title="High score"
                  team={high}
                  place={highPlace}
                  detail={`${formatPoints(a.highScore)} pts`}
                  sport={sport}
                />
                <AwardCard
                  emoji="🪑"
                  title="Bench boss"
                  team={bench}
                  place={benchPlace}
                  detail={`${formatPoints(a.benchPoints)} left on bench`}
                  sport={sport}
                />
                <div className="rounded-2xl comic-border bg-white p-3 text-sm font-bold">
                  <p className="text-lg">😬</p>
                  <p>Closest game</p>
                  <p className="text-xs text-ink-muted">
                    Margin {formatPoints(a.closestMargin)} pts
                  </p>
                </div>
                <div className="rounded-2xl comic-border bg-white p-3 text-sm font-bold">
                  <p className="text-lg">💥</p>
                  <p>Biggest blowout</p>
                  <p className="text-xs text-ink-muted">
                    Margin {formatPoints(a.blowoutMargin)} pts
                  </p>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </AppShell>
  );
}

function AwardCard({
  emoji,
  title,
  team,
  place,
  detail,
  sport,
}: {
  emoji: string;
  title: string;
  team: { id: string; name: string; avatarHue: number };
  place: { place: number; rankTier: import("@/lib/fantasy/types").RankTier };
  detail: string;
  sport: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl comic-border bg-white p-3">
      <span className="text-2xl">{emoji}</span>
      <RankAvatar
        place={place.place}
        rankTier={place.rankTier}
        hue={team.avatarHue}
        name={team.name}
        size="sm"
      />
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase text-ink-muted">{title}</p>
        <Link
          to="/sport/$sportId/teams/$teamId"
          params={{ sportId: sport, teamId: team.id }}
          className="truncate text-sm font-bold hover:underline"
        >
          {team.name}
        </Link>
        <p className="text-xs font-semibold text-ink-muted">{detail}</p>
      </div>
    </div>
  );
}
