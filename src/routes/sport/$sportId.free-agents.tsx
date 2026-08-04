import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { allPlayers } from "@/lib/fantasy/seed";
import { getUserTeam } from "@/lib/fantasy/logic";
import { winningBid } from "@/lib/fantasy/tokens";
import { BEACON_TOKEN_START } from "@/lib/fantasy/types";
import { formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/free-agents")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: FreeAgentsPage,
});

function FreeAgentsPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const placeFaBid = useFantasyStore((s) => s.placeFaBid);
  const resolveFaAuction = useFantasyStore((s) => s.resolveFaAuction);
  const [bids, setBids] = useState<Record<string, string>>({});
  const path = `/sport/${sport}/free-agents`;
  const meta = SPORTS[sport];
  const userTeam = getUserTeam(league);

  const freeAgents = useMemo(() => {
    return allPlayers(sport)
      .filter((p) => league.freeAgents.includes(p.id))
      .sort((a, b) => b.projection - a.projection)
      .slice(0, 100);
  }, [sport, league.freeAgents]);

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Free agents"
      subtitle={`${meta.emoji} Beacon Tokens · not money · start ${BEACON_TOKEN_START}/season`}
    >
      <LeagueNav sport={sport} path={path} />

      {userTeam && (
        <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-sky/40 to-cream p-4">
          <p className="font-display text-sm font-bold text-ink-muted">Your Beacon Tokens</p>
          <p className="font-display text-3xl font-bold">{userTeam.beaconTokens}</p>
          <p className="text-xs font-semibold text-ink-muted">
            Highest bid wins the free agent. Tokens are fellowship currency — never cash.
          </p>
          <p className="mt-1 text-xs font-semibold text-ink-muted">
            {league.freeAgents.length} available · fantasy pool (not every MLB active roster) · top{" "}
            {Math.min(100, league.freeAgents.length)} shown by projection
          </p>
        </div>
      )}

      {!league.joined ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Join the league to bid with Beacon Tokens.
        </p>
      ) : league.draft.status === "live" ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Draft is live — free agency unlocks when the draft completes.
        </p>
      ) : (
        <ul className="space-y-2">
          {freeAgents.map((p) => {
            const auction = league.faAuctions.find((a) => a.playerId === p.id && !a.resolved);
            const high = auction ? winningBid(auction.bids) : null;
            return (
              <li
                key={p.id}
                className="rounded-3xl comic-border bg-white p-3 comic-shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">
                      {p.name}{" "}
                      <span className="text-ink-muted">
                        {p.team} · {p.position}
                      </span>
                    </p>
                    <p className="text-xs font-semibold text-ink-muted">
                      proj {formatPoints(p.projection)}
                      {high
                        ? ` · high bid ${high.amount} tokens`
                        : " · no bids yet"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={userTeam?.beaconTokens ?? 100}
                      className="w-20 rounded-xl comic-border px-2 py-1 text-sm font-bold"
                      placeholder="bid"
                      value={bids[p.id] ?? ""}
                      onChange={(e) =>
                        setBids((b) => ({ ...b, [p.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      type="button"
                      onClick={() => {
                        const amount = Number(bids[p.id]);
                        const r = placeFaBid(sport, p.id, amount);
                        if (!r.ok) toast.error(r.error ?? "Bid failed");
                        else toast.success(`Bid ${amount} tokens on ${p.name}`);
                      }}
                    >
                      Bid
                    </Button>
                    {auction && auction.bids.length > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        type="button"
                        onClick={() => {
                          const r = resolveFaAuction(sport, p.id);
                          if (!r.ok) toast.error(r.error ?? "Resolve failed");
                          else toast.message("Auction resolved");
                        }}
                      >
                        Resolve
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
          {freeAgents.length === 0 && (
            <li className="text-sm font-bold text-ink-muted">No free agents left.</li>
          )}
        </ul>
      )}
    </AppShell>
  );
}
