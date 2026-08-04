import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings } from "@/lib/fantasy/logic";
import { formatPoints, cn } from "@/lib/utils";
import { RANK_META } from "@/lib/fantasy/rank-icons";

export const Route = createFileRoute("/sport/$sportId/standings")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: StandingsPage,
});

function StandingsPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const meta = SPORTS[sport];
  const standings = computeStandings(league);
  const path = `/sport/${sport}/standings`;

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Standings"
      subtitle={`${meta.emoji} ${league.name} · place icons upgrade your cartoon`}
    >
      <LeagueNav sport={sport} path={path} />

      {!league.joined && (
        <p className="mb-4 rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Sign up on the league home to claim a team — standings still show the demo field.
        </p>
      )}

      <div className="overflow-hidden rounded-3xl comic-border comic-shadow bg-white">
        <div className="grid grid-cols-[auto_1fr_auto_auto] gap-2 border-b-[3px] border-ink bg-cream px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-ink-muted">
          <span>Icon</span>
          <span>Team</span>
          <span>W-L</span>
          <span>PF</span>
        </div>
        <ul>
          {standings.map((row, i) => (
            <li key={row.team.id}>
              {row.place === league.playoffSpots + 1 && (
                <div className="border-y-2 border-dashed border-coral bg-coral-soft/40 px-3 py-1 text-center text-[10px] font-bold uppercase tracking-wide text-coral">
                  Lighthouse Cup cut · top {league.playoffSpots}
                </div>
              )}
              <div
                className={cn(
                  "grid grid-cols-[auto_1fr_auto_auto] items-center gap-2 px-3 py-3",
                  i % 2 === 1 && "bg-sky-wash/50",
                  row.team.isUser && league.joined && "bg-coral-soft/60",
                  row.inPlayoffs && "bg-sky/10",
                )}
              >
                <RankAvatar
                  place={row.place}
                  rankTier={row.rankTier}
                  hue={row.team.avatarHue}
                  name={row.team.name}
                  size="sm"
                />
                <div className="min-w-0">
                  <Link
                    to="/sport/$sportId/teams/$teamId"
                    params={{ sportId: sport, teamId: row.team.id }}
                    className="truncate text-sm font-bold hover:underline"
                  >
                    {row.team.name}
                    {row.team.isUser && league.joined ? " (you)" : ""}
                  </Link>
                  <p className="truncate text-xs text-ink-muted">
                    {row.team.ownerName} · {RANK_META[row.rankTier].emoji}{" "}
                    {RANK_META[row.rankTier].label}
                    {row.gb > 0 ? ` · ${row.gb.toFixed(1)} GB` : ""}
                    {row.inPlayoffs ? " · Cup" : ""}
                  </p>
                </div>
                <span className="font-display text-sm font-bold tabular-nums">
                  {row.team.wins}-{row.team.losses}
                  {row.team.ties ? `-${row.team.ties}` : ""}
                </span>
                <span className="font-display text-sm font-bold tabular-nums">
                  {formatPoints(row.team.pointsFor, 0)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {(Object.keys(RANK_META) as (keyof typeof RANK_META)[]).map((tier) => (
          <div
            key={tier}
            className="rounded-2xl comic-border bg-cream px-2 py-2 text-center text-[11px] font-bold"
          >
            <span className="text-lg">{RANK_META[tier].emoji}</span>
            <p>{RANK_META[tier].label}</p>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
