import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings, getUserTeam } from "@/lib/fantasy/logic";
import { playerMap } from "@/lib/fantasy/seed";
import { formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/roster")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: RosterPage,
});

function RosterPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const meta = SPORTS[sport];
  const path = `/sport/${sport}/roster`;
  const userTeam = getUserTeam(league);
  const standings = computeStandings(league);
  const players = playerMap(sport);

  if (!isSportId(sportId)) return null;

  if (!league.joined || !userTeam) {
    return (
      <AppShell title="Roster" subtitle="Join the league first">
        <LeagueNav sport={sport} path={path} />
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-5 text-center">
          <p className="font-display text-lg font-bold">No roster yet</p>
          <p className="mt-1 text-sm font-semibold text-ink-muted">
            Sign up for {meta.shortName} to claim your team.
          </p>
          <Button asChild className="mt-4">
            <Link to="/sport/$sportId" params={{ sportId: sport }}>
              Go to signup
            </Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const row = standings.find((r) => r.team.id === userTeam.id)!;

  return (
    <AppShell title="My roster" subtitle={`${userTeam.name} · ${meta.scoringLabel}`}>
      <LeagueNav sport={sport} path={path} />

      <div className="mb-4 flex items-center gap-3 rounded-3xl comic-border comic-shadow bg-cream p-3">
        <RankAvatar
          place={row.place}
          rankTier={row.rankTier}
          hue={userTeam.avatarHue}
          name={userTeam.name}
          size="md"
        />
        <div>
          <p className="font-display text-lg font-bold">{userTeam.name}</p>
          <p className="text-sm font-bold text-ink-muted">
            Place #{row.place} · {userTeam.wins}-{userTeam.losses} · PF{" "}
            {formatPoints(userTeam.pointsFor, 0)}
          </p>
          <p className="text-xs font-semibold text-ink-muted">
            {userTeam.roster.length} roster slots · other players are free agents (Tokens tab)
          </p>
        </div>
      </div>

      <ul className="space-y-2">
        {userTeam.roster.map((slot, i) => {
          const p = slot.playerId ? players.get(slot.playerId) : null;
          return (
            <li
              key={`${slot.slot}-${i}`}
              className="flex items-center justify-between gap-2 rounded-2xl comic-border bg-white px-3 py-2"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-10 items-center justify-center rounded-xl bg-ink text-[10px] font-bold text-cream">
                  {slot.slot}
                </span>
                <div>
                  <p className="text-sm font-bold">{p?.name ?? "Empty"}</p>
                  <p className="text-xs text-ink-muted">
                    {p
                      ? `${p.team} · ${p.position}${p.injury ? ` · ${p.injury}` : ""}`
                      : "—"}
                  </p>
                </div>
              </div>
              {p && (
                <span className="text-xs font-bold text-ink-muted">
                  proj {formatPoints(p.projection)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}
