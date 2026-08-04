import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { useFantasyStore } from "@/lib/fantasy/store";
import { computeLeagueInsights } from "@/lib/fantasy/insights";
import { cn, formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/insights")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: InsightsPage,
});

function InsightsPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const path = `/sport/${sport}/insights`;
  const meta = SPORTS[sport];
  const insights = useMemo(() => computeLeagueInsights(league), [league]);

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="League IQ"
      subtitle={`${meta.emoji} Luck · schedule · Elo · all-play — beyond the box score`}
    >
      <LeagueNav sport={sport} path={path} />

      {!league.joined ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Join the league to unlock intelligence.
        </p>
      ) : (
        <>
          <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-sky/30 to-cream p-4">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">
              Open-source inspired · leeger-style analytics
            </p>
            <ul className="mt-2 space-y-2">
              {insights.headlines.map((h) => (
                <li key={h} className="text-sm font-bold leading-snug">
                  {h}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] font-semibold text-ink-muted">{insights.methodNote}</p>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-2 text-center">
            {[
              ["Elo", "Chess ladder on H2H"],
              ["Luck", "W vs Pythagorean"],
              ["SOS", "Opponent PF avg"],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl comic-border bg-white px-2 py-2">
                <p className="font-display text-sm font-bold">{t}</p>
                <p className="text-[10px] font-semibold text-ink-muted">{d}</p>
              </div>
            ))}
          </div>

          <ul className="space-y-2">
            {insights.teams.map((t, i) => (
              <li
                key={t.teamId}
                className={cn(
                  "rounded-3xl comic-border bg-white p-3",
                  t.isUser && "ring-2 ring-sky bg-sky/10",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold">
                      #{i + 1} {t.teamName}
                      {t.isUser ? " · you" : ""}
                    </p>
                    <p className="text-xs font-semibold text-ink-muted">
                      {t.wins}-{t.losses}
                      {t.ties ? `-${t.ties}` : ""} · exp {t.expectedWins}W ·{" "}
                      <span
                        className={cn(
                          t.luckLabel === "lucky" && "text-emerald-700",
                          t.luckLabel === "unlucky" && "text-coral",
                        )}
                      >
                        {t.luckLabel} ({t.luckWins >= 0 ? "+" : ""}
                        {t.luckWins})
                      </span>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-ink-muted">{t.blurb}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-xl font-bold">{t.elo}</p>
                    <p className="text-[10px] font-bold uppercase text-ink-muted">Elo</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-bold uppercase text-ink-muted">
                  <span className="rounded-full bg-cream px-2 py-0.5">
                    SOS #{t.sosRank} · {formatPoints(t.strengthOfSchedule, 1)}
                  </span>
                  <span className="rounded-full bg-cream px-2 py-0.5">
                    All-play {t.allPlayWins}-{t.allPlayLosses}
                  </span>
                  <span className="rounded-full bg-cream px-2 py-0.5">
                    PF {formatPoints(t.pf, 0)} / PA {formatPoints(t.pa, 0)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </AppShell>
  );
}
