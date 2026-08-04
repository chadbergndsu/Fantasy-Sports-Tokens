import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { getUserTeam } from "@/lib/fantasy/logic";
import { playerMap } from "@/lib/fantasy/seed";
import { startSitCoach } from "@/lib/fantasy/coach";
import { cn, formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/coach")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: CoachPage,
});

function CoachPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const applyOptimalLineup = useFantasyStore((s) => s.applyOptimalLineup);
  const path = `/sport/${sport}/coach`;
  const meta = SPORTS[sport];
  const userTeam = getUserTeam(league);
  const players = playerMap(sport);
  const advice = userTeam
    ? startSitCoach(userTeam, players, league.currentWeek)
    : [];

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Start / Sit coach"
      subtitle={`${meta.emoji} Week ${league.currentWeek} · injuries + projections`}
    >
      <LeagueNav sport={sport} path={path} />

      {!league.joined || !userTeam ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Join the league to get lineup advice.
        </p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-3xl comic-border comic-shadow bg-cream p-4">
            <div>
              <p className="text-sm font-bold text-ink-muted">
                Advice only — you set the lineup on Roster
              </p>
              <p className="text-xs font-semibold text-ink-muted">
                Tap players there to start/sit manually, or use one-tap optimize
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link to="/sport/$sportId/roster" params={{ sportId: sport }}>
                  Edit lineup
                </Link>
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const r = applyOptimalLineup(sport);
                  if (!r.ok) toast.error(r.error ?? "Failed");
                  else toast.success("Lineup optimized — tweak on Roster anytime");
                }}
              >
                Apply optimal
              </Button>
            </div>
          </div>

          <ul className="space-y-2">
            {advice.map((a) => {
              const p = players.get(a.playerId);
              return (
                <li
                  key={a.playerId}
                  className={cn(
                    "rounded-3xl comic-border bg-white p-3",
                    a.action === "start" && "border-sky bg-sky/10",
                    a.action === "sit" && "bg-coral-soft/50",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">
                        {a.name}{" "}
                        <span className="text-ink-muted">
                          {a.slot} · {a.position}
                          {p?.injury ? ` · ${p.injury}` : ""}
                        </span>
                      </p>
                      <p className="text-xs font-semibold text-ink-muted">{a.reason}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg font-bold">
                        {formatPoints(a.score)}
                      </p>
                      <p className="text-[10px] font-bold uppercase text-ink-muted">
                        {a.action}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </AppShell>
  );
}
