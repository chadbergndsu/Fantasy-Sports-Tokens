import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { LiveMatchupCard } from "@/components/fantasy/live-matchup-card";
import { MlbSlateCard } from "@/components/fantasy/mlb-slate";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings, weekMatchups } from "@/lib/fantasy/logic";
import { enrichMatchup } from "@/lib/fantasy/live";

export const Route = createFileRoute("/sport/$sportId/scoreboard")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: ScoreboardPage,
});

function ScoreboardPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const tick = useFantasyStore((s) => s.tickLiveScoreboard);
  const path = `/sport/${sport}/scoreboard`;
  const meta = SPORTS[sport];
  const standings = computeStandings(league);
  const matchups = weekMatchups(league, league.currentWeek);

  useEffect(() => {
    const id = window.setInterval(() => {
      tick(sport);
    }, 15000);
    return () => window.clearInterval(id);
  }, [sport, tick]);

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Live scores"
      subtitle={`${meta.emoji} Week ${league.currentWeek} · win prob · Yahoo can't hug this hard`}
    >
      <LeagueNav sport={sport} path={path} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-coral-soft to-sky/40 p-3">
        <div>
          <p className="font-display text-sm font-bold">Beat-Yahoo scoreboard</p>
          <p className="text-xs font-semibold text-ink-muted">
            Live progress bars, projected finals, and win probability — not just a number dump.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            tick(sport);
            toast.message("Scores advanced");
          }}
        >
          Refresh live
        </Button>
      </div>

      {sport === "mlb" && (
        <div className="mb-4">
          <MlbSlateCard />
        </div>
      )}

      <div className="space-y-3">
        {matchups.map((m) => {
          const e = enrichMatchup(league, m);
          const homePlace = standings.find((s) => s.team.id === e.home.id)!;
          const awayPlace = standings.find((s) => s.team.id === e.away.id)!;
          return (
            <LiveMatchupCard
              key={m.id}
              sportId={sport}
              home={e.home}
              away={e.away}
              homePlace={homePlace}
              awayPlace={awayPlace}
              homePts={m.home.points}
              awayPts={m.away.points}
              homeProj={e.homeProj}
              awayProj={e.awayProj}
              homeWin={e.homeWin}
              awayWin={e.awayWin}
              progress={e.progress}
              isLive={e.isLive}
              isFinal={e.isFinal}
              matchupId={m.id}
            />
          );
        })}
      </div>
    </AppShell>
  );
}
