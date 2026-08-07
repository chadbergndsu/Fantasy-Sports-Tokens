import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { onTheClockTeamId } from "@/lib/fantasy/draft-live";
import { allPlayers } from "@/lib/fantasy/seed";
import { cn, formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/draft")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: DraftPage,
});

function DraftPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const startLiveDraft = useFantasyStore((s) => s.startLiveDraft);
  const draftTick = useFantasyStore((s) => s.draftTick);
  const makeDraftPick = useFantasyStore((s) => s.makeDraftPick);
  const claimTeam = useFantasyStore((s) => s.claimTeam);
  const path = `/sport/${sport}/draft`;
  const meta = SPORTS[sport];

  useEffect(() => {
    if (league.draft.status !== "live") return;
    const id = window.setInterval(() => draftTick(sport), 1000);
    return () => window.clearInterval(id);
  }, [league.draft.status, sport, draftTick]);

  const clockTeamId = onTheClockTeamId(league.draft);
  const clockTeam = league.teams.find((t) => t.id === clockTeamId);
  const players = useMemo(() => allPlayers(sport), [sport]);
  const playerById = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  const available = useMemo(() => {
    return players
      .filter((p) => league.freeAgents.includes(p.id))
      .sort((a, b) => b.projection - a.projection);
  }, [players, league.freeAgents]);

  const isUserTurn = Boolean(clockTeam?.isUser && league.draft.status === "live");

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Live draft"
      subtitle={`${meta.emoji} Snake draft · ${league.draft.secondsPerPick}s clock · CPU auto-pick`}
    >
      <LeagueNav sport={sport} path={path} />

      {!league.joined ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Join the league to run the draft board.
        </p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-3xl comic-border comic-shadow bg-cream p-4">
            <div className="flex-1">
              <p className="font-display text-sm font-bold uppercase text-ink-muted">
                Status: {league.draft.status}
              </p>
              {league.draft.status === "live" ? (
                <>
                  <p className="font-display text-2xl font-bold">
                    Pass the phone → {clockTeam?.ownerName ?? clockTeam?.name ?? "—"}
                  </p>
                  <p className="text-sm font-bold text-ink-muted">
                    {clockTeam?.name}
                    {clockTeam?.isUser ? " · your seat" : " · claim seat below if it's you"} · Pick #
                    {league.draft.pickIndex + 1} / {league.draft.pickQueue.length}
                  </p>
                </>
              ) : league.draft.status === "complete" ? (
                <p className="font-display text-xl font-bold">
                  Draft complete · {league.draft.picks.length} picks in the archive
                </p>
              ) : (
                <p className="font-display text-xl font-bold">Draft not started</p>
              )}
            </div>
            <div
              className={cn(
                "flex h-20 w-20 flex-col items-center justify-center rounded-full comic-border comic-shadow font-display",
                league.draft.status === "live" ? "bg-coral text-white" : "bg-white text-ink",
              )}
            >
              <span className="text-3xl font-bold tabular-nums">
                {league.draft.status === "live" ? league.draft.secondsLeft : "—"}
              </span>
              <span className="text-[10px] font-bold uppercase">sec</span>
            </div>
            <Button
              type="button"
              variant={league.draft.status === "live" ? "outline" : "default"}
              onClick={() => {
                if (
                  league.draft.status === "live" &&
                  !window.confirm("Restart live draft? Rosters clear and tokens reset.")
                ) {
                  return;
                }
                startLiveDraft(sport);
                toast.success("Live snake draft started!");
              }}
            >
              {league.draft.status === "live" ? "Restart draft" : "Start live draft"}
            </Button>
          </div>

          {(sport === "nfl" || sport === "cfb") && league.draft.status !== "complete" && (
            <section className="mb-4 rounded-3xl comic-border comic-shadow bg-sky/20 p-4">
              <p className="font-display text-sm font-bold">Pass-the-phone seats</p>
              <p className="text-xs font-semibold text-ink-muted">
                Fellowship hall draft: when it&apos;s your turn, tap your team so picks land on your roster.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {league.teams.map((t) => (
                  <Button
                    key={t.id}
                    size="sm"
                    type="button"
                    variant={t.isUser ? "default" : t.id === clockTeamId ? "sky" : "outline"}
                    onClick={() => {
                      const r = claimTeam(sport, t.id);
                      if (r.ok) toast.success(`${t.name} — you're on the clock seat`);
                      else toast.error(r.error);
                    }}
                  >
                    {t.ownerName}
                  </Button>
                ))}
              </div>
            </section>
          )}

          {league.draft.status === "live" && (
            <section className="mb-5">
              <h2 className="mb-2 font-display text-lg font-bold">
                Available {isUserTurn ? "— tap to draft" : ""}
              </h2>
              <ul className="max-h-64 space-y-2 overflow-y-auto rounded-3xl comic-border bg-white p-2">
                {available.slice(0, 40).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-cream px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-bold">
                        {p.name}{" "}
                        <span className="text-ink-muted">
                          {p.team} · {p.position}
                        </span>
                      </p>
                      <p className="text-xs font-semibold text-ink-muted">
                        proj {formatPoints(p.projection)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      type="button"
                      disabled={!isUserTurn}
                      onClick={() => {
                        const r = makeDraftPick(sport, p.id);
                        if (!r.ok) toast.error(r.error ?? "Pick failed");
                        else toast.message(`Drafted ${p.name}`);
                      }}
                    >
                      Draft
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-2 font-display text-lg font-bold">Pick archive</h2>
            <ol className="space-y-1 rounded-3xl comic-border comic-shadow bg-white p-3">
              {[...league.draft.picks].reverse().slice(0, 30).map((pick) => {
                const team = league.teams.find((t) => t.id === pick.teamId);
                const pl = playerById.get(pick.playerId);
                return (
                  <li
                    key={`${pick.overall}-${pick.playerId}`}
                    className="flex items-center justify-between gap-2 border-b border-ink/10 py-1.5 text-sm last:border-0"
                  >
                    <span className="font-bold text-ink-muted">
                      {pick.round}.{pick.pickInRound}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-bold">
                      {pl?.name ?? pick.playerId}
                      <span className="text-ink-muted"> · {team?.name}</span>
                    </span>
                    {pick.auto && (
                      <span className="text-[10px] font-bold uppercase text-ink-muted">auto</span>
                    )}
                  </li>
                );
              })}
              {league.draft.picks.length === 0 && (
                <li className="text-sm font-semibold text-ink-muted">No picks yet.</li>
              )}
            </ol>
          </section>
        </>
      )}
    </AppShell>
  );
}
