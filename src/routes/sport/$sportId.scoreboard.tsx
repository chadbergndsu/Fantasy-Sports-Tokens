import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { LiveMatchupCard } from "@/components/fantasy/live-matchup-card";
import { MlbSlateCard } from "@/components/fantasy/mlb-slate";
import { FootballSlateCard } from "@/components/fantasy/football-slate";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings, weekMatchups } from "@/lib/fantasy/logic";
import { enrichMatchup } from "@/lib/fantasy/live";
import { hrHitterPool, weekPicks, weekStatus } from "@/lib/fantasy/hr-derby";
import { lockCountdownBlurb } from "@/lib/fantasy/season";

export const Route = createFileRoute("/sport/$sportId/scoreboard")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: ScoreboardPage,
});

function HrScoreboard() {
  const hr = useFantasyStore((s) => s.hrDerby);
  const lockHrWeekLive = useFantasyStore((s) => s.lockHrWeekLive);
  const refreshHrLive = useFantasyStore((s) => s.refreshHrLive);
  const advanceHrWeek = useFantasyStore((s) => s.advanceHrWeek);
  const path = "/sport/mlb/scoreboard";
  const week = hr.currentWeek;
  const status = weekStatus(hr, week);
  const pool = useMemo(() => new Map(hrHitterPool().map((p) => [p.id, p])), []);
  const result = status.result;

  const renderSide = (id: "chad" | "john") => {
    const side = hr.sides[id];
    const picks = weekPicks(side, week);
    const total = result
      ? id === "chad"
        ? result.chadTotal
        : result.johnTotal
      : null;
    return (
      <div className="rounded-3xl comic-border comic-shadow bg-white p-4">
        <p className="text-[10px] font-bold uppercase text-ink-muted">{side.displayName}</p>
        <p className="font-display text-3xl font-bold">
          {total === null ? "—" : total}{" "}
          <span className="text-base font-bold text-ink-muted">HR</span>
        </p>
        <ul className="mt-2 space-y-1">
          {picks.length === 0 && (
            <li className="text-xs font-semibold text-ink-muted">No picks yet</li>
          )}
          {picks.map((pid) => {
            const p = pool.get(pid);
            const hrs = result?.playerHrs[pid];
            const d = result?.details?.[pid];
            return (
              <li key={pid} className="text-sm font-bold">
                <div className="flex justify-between gap-2">
                  <span>
                    {p?.name ?? pid}{" "}
                    <span className="text-xs font-semibold text-ink-muted">
                      {p?.team}
                      {d?.injuryCode === "il" ? " · IL" : ""}
                    </span>
                  </span>
                  <span>{typeof hrs === "number" ? `${hrs}` : "·"}</span>
                </div>
                {d && (
                  <p className="text-[10px] font-semibold text-ink-muted">
                    {d.games}G in window
                    {d.playedYesterday ? ` · yday ${d.hrsYesterday} HR` : ""}
                    {d.teamGamesInWindow === 0 ? " · team off" : ""}
                    {d.note ? ` · ${d.note}` : ""}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <AppShell
      title="HR board"
      subtitle={`Week ${week} · live MLB HRs · IL + schedule`}
    >
      <LeagueNav sport="mlb" path={path} />

      <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-coral-soft to-amber-100 p-3">
        <p className="font-display text-sm font-bold">Season</p>
        <p className="text-sm font-bold">
          {hr.sides.chad.displayName} {hr.season.chadWins}W · {hr.season.chadHrs} HR total
          {"  ·  "}
          {hr.sides.john.displayName} {hr.season.johnWins}W · {hr.season.johnHrs} HR total
          {hr.season.ties ? ` · ${hr.season.ties} ties` : ""}
        </p>
        {result?.window && (
          <p className="mt-1 text-xs font-semibold text-ink-muted">
            Window {result.window.start} → {result.window.end} · source{" "}
            {result.source ?? "—"}
          </p>
        )}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        {renderSide("chad")}
        {renderSide("john")}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {!status.locked && (
          <Button
            type="button"
            onClick={async () => {
              const r = await lockHrWeekLive();
              if (!r.ok) toast.error(r.error ?? "Both need 3 picks");
              else toast.success(`Scored from MLB (${r.source})`);
            }}
          >
            Lock & score (live)
          </Button>
        )}
        {status.locked && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                const r = await refreshHrLive();
                if (!r.ok) toast.error(r.error);
                else toast.success(`Refreshed (${r.source})`);
              }}
            >
              Refresh live HRs
            </Button>
            <Button
              type="button"
              onClick={() => {
                const r = advanceHrWeek();
                if (!r.ok) toast.error(r.error);
                else toast.success("Advanced to next week");
              }}
            >
              Next week
            </Button>
          </>
        )}
        <Button asChild variant="secondary">
          <Link to="/sport/$sportId/picks" params={{ sportId: "mlb" }}>
            Edit picks
          </Link>
        </Button>
      </div>

      <MlbSlateCard />
    </AppShell>
  );
}

function ClassicScoreboard({ sport }: { sport: "nfl" | "cfb" }) {
  const league = useFantasyStore((s) => s.leagues[sport]);
  const tick = useFantasyStore((s) => s.tickLiveScoreboard);
  const scoreNflWeekLive = useFantasyStore((s) => s.scoreNflWeekLive);
  const scoreCfbWeekProjections = useFantasyStore((s) => s.scoreCfbWeekProjections);
  const applyCalendarLock = useFantasyStore((s) => s.applyCalendarLock);
  const path = `/sport/${sport}/scoreboard`;
  const meta = SPORTS[sport];
  const standings = computeStandings(league);
  const matchups = weekMatchups(league, league.currentWeek);

  useEffect(() => {
    if (sport === "nfl") return;
    const id = window.setInterval(() => {
      tick(sport);
    }, 15000);
    return () => window.clearInterval(id);
  }, [sport, tick]);

  useEffect(() => {
    if (!league.joined) return;
    const r = applyCalendarLock(sport);
    if (r.ok && r.applied) {
      toast.message("Lineups auto-locked for kickoff window");
    }
  }, [league.joined, league.currentWeek, sport, applyCalendarLock]);

  return (
    <AppShell
      title="Live scores"
      subtitle={`${meta.emoji} Week ${league.currentWeek} · ${lockCountdownBlurb(sport, league.currentWeek)}`}
    >
      <LeagueNav sport={sport} path={path} />

      <FootballSlateCard kind={sport} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-coral-soft to-sky/40 p-3">
        <div>
          <p className="font-display text-sm font-bold">
            {sport === "nfl"
              ? "Sleeper stats → Beacon PPR"
              : "CFB projections + ESPN slate"}
          </p>
          <p className="text-xs font-semibold text-ink-muted">
            {sport === "nfl"
              ? "Free public stats, scored with our full PPR rules (we own the league)."
              : "No free CFB box-score API yet — score from projections; watch the ESPN slate."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {sport === "nfl" && (
            <Button
              type="button"
              onClick={async () => {
                const r = await scoreNflWeekLive({ week: league.currentWeek });
                if (r.ok) toast.success(`Week ${league.currentWeek} scored (${r.source})`);
                else toast.error(r.error ?? "Live score failed");
              }}
            >
              Score from Sleeper
            </Button>
          )}
          {sport === "cfb" && (
            <Button
              type="button"
              onClick={() => {
                const r = scoreCfbWeekProjections({ week: league.currentWeek });
                if (r.ok) toast.success(`Week ${league.currentWeek} projection scored`);
                else toast.error(r.error ?? "Score failed");
              }}
            >
              Score projections
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              tick(sport);
              toast.message("Sim scores advanced");
            }}
          >
            Tick sim
          </Button>
        </div>
      </div>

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

function ScoreboardPage() {
  const { sportId } = Route.useParams();
  if (!isSportId(sportId)) return null;
  if (sportId === "mlb") return <HrScoreboard />;
  return <ClassicScoreboard sport={sportId} />;
}
