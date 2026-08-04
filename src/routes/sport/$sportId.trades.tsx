import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { getUserTeam } from "@/lib/fantasy/logic";
import { playerMap } from "@/lib/fantasy/seed";

export const Route = createFileRoute("/sport/$sportId/trades")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: TradesPage,
});

function TradesPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const proposeTrade = useFantasyStore((s) => s.proposeTrade);
  const respondTrade = useFantasyStore((s) => s.respondTrade);
  const path = `/sport/${sport}/trades`;
  const meta = SPORTS[sport];
  const userTeam = getUserTeam(league);
  const players = playerMap(sport);

  const partners = league.teams.filter((t) => !t.isUser);
  const [toTeamId, setToTeamId] = useState(partners[0]?.id ?? "");
  const [offer, setOffer] = useState<string[]>([]);
  const [request, setRequest] = useState<string[]>([]);

  const theirRoster = useMemo(() => {
    const t = league.teams.find((x) => x.id === toTeamId);
    return t?.roster.map((s) => s.playerId).filter(Boolean) as string[];
  }, [league.teams, toTeamId]);

  const mine = userTeam?.roster.map((s) => s.playerId).filter(Boolean) as string[];

  if (!isSportId(sportId)) return null;

  const toggle = (list: string[], id: string, set: (v: string[]) => void) => {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  return (
    <AppShell
      title="Trades"
      subtitle={`${meta.emoji} Fellowship trades · no money side deals`}
    >
      <LeagueNav sport={sport} path={path} />

      {!league.joined || !userTeam ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Join to propose trades.
        </p>
      ) : (
        <>
          <section className="mb-5 rounded-3xl comic-border comic-shadow bg-cream p-4">
            <p className="font-display text-sm font-bold">Propose a trade</p>
            <label className="mt-2 block text-xs font-bold text-ink-muted">
              Partner team
              <select
                className="mt-1 w-full rounded-2xl comic-border bg-white px-3 py-2 text-sm font-bold"
                value={toTeamId}
                onChange={(e) => {
                  setToTeamId(e.target.value);
                  setRequest([]);
                }}
              >
                {partners.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold text-ink-muted">You offer</p>
                <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto">
                  {mine?.map((id) => {
                    const p = players.get(id);
                    return (
                      <li key={id}>
                        <label className="flex items-center gap-2 text-xs font-bold">
                          <input
                            type="checkbox"
                            checked={offer.includes(id)}
                            onChange={() => toggle(offer, id, setOffer)}
                          />
                          {p?.name} ({p?.position})
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <p className="text-xs font-bold text-ink-muted">You request</p>
                <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto">
                  {theirRoster?.map((id) => {
                    const p = players.get(id);
                    return (
                      <li key={id}>
                        <label className="flex items-center gap-2 text-xs font-bold">
                          <input
                            type="checkbox"
                            checked={request.includes(id)}
                            onChange={() => toggle(request, id, setRequest)}
                          />
                          {p?.name} ({p?.position})
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <Button
              className="mt-3"
              type="button"
              onClick={() => {
                const r = proposeTrade(sport, toTeamId, offer, request);
                if (!r.ok) toast.error(r.error ?? "Failed");
                else {
                  toast.success("Trade proposed");
                  setOffer([]);
                  setRequest([]);
                }
              }}
            >
              Send proposal
            </Button>
            <p className="mt-2 text-[11px] font-semibold text-ink-muted">
              Demo tip: Accept your own proposal to complete a trade with a CPU team.
            </p>
          </section>

          <section>
            <h2 className="mb-2 font-display text-lg font-bold">Trade board</h2>
            <ul className="space-y-2">
              {league.trades.map((t) => {
                const from = league.teams.find((x) => x.id === t.fromTeamId);
                const to = league.teams.find((x) => x.id === t.toTeamId);
                return (
                  <li
                    key={t.id}
                    className="rounded-3xl comic-border bg-white p-3 text-sm font-bold"
                  >
                    <p>
                      {from?.name} → {to?.name}{" "}
                      <span className="text-ink-muted">· {t.status}</span>
                    </p>
                    <p className="text-xs font-semibold text-ink-muted">
                      Offer {t.offerPlayerIds.map((id) => players.get(id)?.name).join(", ") || "—"}{" "}
                      ⇄ Request{" "}
                      {t.requestPlayerIds.map((id) => players.get(id)?.name).join(", ") || "—"}
                    </p>
                    {t.status === "pending" && (
                      <div className="mt-2 flex gap-2">
                        <Button
                          size="sm"
                          type="button"
                          onClick={() => {
                            const r = respondTrade(sport, t.id, true);
                            if (!r.ok) toast.error(r.error ?? "Failed");
                            else toast.success("Trade accepted");
                          }}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          onClick={() => {
                            respondTrade(sport, t.id, false);
                            toast.message("Trade closed");
                          }}
                        >
                          Decline / Cancel
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
              {league.trades.length === 0 && (
                <li className="text-sm font-semibold text-ink-muted">No trades yet.</li>
              )}
            </ul>
          </section>
        </>
      )}
    </AppShell>
  );
}
