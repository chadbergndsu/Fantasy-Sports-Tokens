import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings } from "@/lib/fantasy/logic";
import { playerMap } from "@/lib/fantasy/seed";
import { RANK_META } from "@/lib/fantasy/rank-icons";
import { formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/teams/$teamId")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: TeamProfilePage,
});

function TeamProfilePage() {
  const { sportId, teamId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const team = league.teams.find((t) => t.id === teamId);
  const standings = computeStandings(league);
  const row = standings.find((s) => s.team.id === teamId);
  const players = playerMap(sport);
  const path = `/sport/${sport}/teams/${teamId}`;
  const meta = SPORTS[sport];

  if (!isSportId(sportId)) return null;
  if (!team || !row) {
    return (
      <AppShell title="Team" subtitle="Not found">
        <LeagueNav sport={sport} path={`/sport/${sport}`} />
        <ButtonLink sport={sport} />
      </AppShell>
    );
  }

  return (
    <AppShell title={team.name} subtitle={`${meta.emoji} ${team.ownerName}`}>
      <LeagueNav sport={sport} path={path} />

      <div className="mb-5 flex items-center gap-4 rounded-3xl comic-border comic-shadow bg-cream p-4">
        <RankAvatar
          place={row.place}
          rankTier={row.rankTier}
          hue={team.avatarHue}
          name={team.name}
          size="lg"
        />
        <div>
          <p className="font-display text-xl font-bold">
            #{row.place} · {RANK_META[row.rankTier].label}
          </p>
          <p className="text-sm font-bold text-ink-muted">
            {team.wins}-{team.losses}
            {team.ties ? `-${team.ties}` : ""} · PF {formatPoints(team.pointsFor, 0)} · PA{" "}
            {formatPoints(team.pointsAgainst, 0)}
          </p>
          <p className="text-xs font-semibold text-ink-muted">
            {row.inPlayoffs
              ? `In Lighthouse Cup cut (top ${league.playoffSpots})`
              : `Outside Cup cut · ${row.gb.toFixed(1)} GB`}
          </p>
          <p className="mt-1 text-xs font-bold">Beacon Tokens: {team.beaconTokens}</p>
        </div>
      </div>

      <h2 className="mb-2 font-display text-lg font-bold">Roster</h2>
      <ul className="space-y-2">
        {team.roster.map((slot, i) => {
          const p = slot.playerId ? players.get(slot.playerId) : null;
          return (
            <li
              key={`${slot.slot}-${i}`}
              className="flex justify-between rounded-2xl comic-border bg-white px-3 py-2 text-sm font-bold"
            >
              <span>
                <span className="mr-2 inline-block w-10 text-ink-muted">{slot.slot}</span>
                {p?.name ?? "Empty"}
                {p?.injury ? (
                  <span className="ml-1 text-coral">({p.injury})</span>
                ) : null}
              </span>
              <span className="text-xs text-ink-muted">
                {p ? `${p.team} · proj ${formatPoints(p.projection)}` : "—"}
              </span>
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}

function ButtonLink({ sport }: { sport: string }) {
  return (
    <Link to="/sport/$sportId/standings" params={{ sportId: sport }} className="font-bold underline">
      Back to standings
    </Link>
  );
}
