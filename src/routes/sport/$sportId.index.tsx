import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import type { SportId } from "@/lib/fantasy/types";
import { computeStandings, getUserTeam, weekMatchups } from "@/lib/fantasy/logic";
import { enrichMatchup } from "@/lib/fantasy/live";
import { insightForTeam } from "@/lib/fantasy/insights";
import { LiveMatchupCard } from "@/components/fantasy/live-matchup-card";
import { RANK_META } from "@/lib/fantasy/rank-icons";

export const Route = createFileRoute("/sport/$sportId/")({
  component: SportHomePage,
});

function SportHomePage() {
  const { sportId } = Route.useParams();
  const sport: SportId = isSportId(sportId) ? sportId : "nfl";
  const meta = SPORTS[sport];
  const league = useFantasyStore((s) => s.leagues[sport]);
  const joinLeague = useFantasyStore((s) => s.joinLeague);
  const setLastSport = useFantasyStore((s) => s.setLastSport);
  const [code, setCode] = useState(league.code);
  const path = `/sport/${sport}`;

  if (!isSportId(sportId)) return null;

  if (!league.joined) {
    return (
      <AppShell title={`Join ${meta.shortName}`} subtitle={meta.tagline}>
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-5">
          <p className="text-5xl" aria-hidden>
            {meta.emoji}
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold">{league.name}</h2>
          <p className="mt-1 text-sm font-semibold text-ink-muted">
            Yahoo-style signup · 10 teams · {meta.scoringLabel}
          </p>
          <p className="mt-4 text-sm font-bold">Invite code</p>
          <input
            className="mt-2 w-full rounded-2xl comic-border bg-white px-4 py-3 font-mono text-sm font-bold uppercase outline-none focus:ring-2 focus:ring-sky"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={league.code}
            autoCapitalize="characters"
          />
          <p className="mt-2 text-xs font-semibold text-ink-muted">
            Demo code is prefilled: <strong>{league.code}</strong>
          </p>
          <Button
            className="mt-4 w-full"
            type="button"
            onClick={() => {
              const res = joinLeague(sport, code);
              if (!res.ok) {
                toast.error(res.error ?? "Could not join");
                return;
              }
              setLastSport(sport);
              toast.success(`Welcome to ${league.name}!`);
            }}
          >
            Sign up for {meta.shortName}
          </Button>
          <Button asChild className="mt-2 w-full" variant="secondary">
            <Link to="/">Back to sports</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const standings = computeStandings(league);
  const userTeam = getUserTeam(league);
  const userRow = standings.find((r) => r.team.id === userTeam?.id);
  const userInsight = userTeam ? insightForTeam(league, userTeam.id) : null;
  const matchups = weekMatchups(league, league.currentWeek);

  const myMatchup = matchups.find(
    (m) =>
      m.home.teamId === userTeam?.id || m.away.teamId === userTeam?.id,
  );

  return (
    <AppShell
      title={league.name}
      subtitle={`Week ${league.currentWeek} of ${league.totalWeeks} · command center`}
    >
      <LeagueNav sport={sport} path={path} />

      {league.commissionerNote && (
        <div className="mb-4 rounded-3xl comic-border comic-shadow bg-amber-50 p-3">
          <p className="text-[10px] font-bold uppercase text-ink-muted">
            Commissioner
          </p>
          <p className="text-sm font-bold">{league.commissionerNote}</p>
        </div>
      )}

      {userRow && userTeam && (
        <div className="mb-4 flex items-center gap-4 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-coral-soft to-cream p-4">
          <RankAvatar
            place={userRow.place}
            rankTier={userRow.rankTier}
            hue={userTeam.avatarHue}
            name={userTeam.name}
            size="lg"
          />
          <div>
            <p className="font-display text-xl font-bold">{userTeam.name}</p>
            <p className="text-sm font-bold text-ink-muted">
              {userTeam.ownerName} · {userTeam.wins}-{userTeam.losses}
              {userTeam.ties ? `-${userTeam.ties}` : ""}
              {userRow.inPlayoffs ? " · Cup pace" : " · hunting cut"}
            </p>
            <p className="mt-1 text-sm font-bold">
              {RANK_META[userRow.rankTier].emoji} {RANK_META[userRow.rankTier].label}{" "}
              · {userTeam.beaconTokens} tokens
              {league.lineupsLocked ? " · LOCKED" : ""}
            </p>
            {userInsight && (
              <p className="mt-1 text-xs font-semibold text-ink-muted">
                Elo {userInsight.elo} · {userInsight.luckLabel} ({userInsight.luckWins >= 0 ? "+" : ""}
                {userInsight.luckWins} vs expected) · SOS #{userInsight.sosRank}
              </p>
            )}
          </div>
        </div>
      )}

      {userInsight && (
        <Link
          to="/sport/$sportId/insights"
          params={{ sportId: sport }}
          className="mb-4 block rounded-3xl comic-border comic-shadow bg-sky/20 p-3 transition hover:bg-sky/30"
        >
          <p className="text-[10px] font-bold uppercase text-ink-muted">League IQ</p>
          <p className="text-sm font-bold">{userInsight.blurb}</p>
          <p className="mt-1 text-xs font-semibold text-coral underline">
            Luck · schedule · Elo · all-play →
          </p>
        </Link>
      )}

      {myMatchup && userTeam && (
        <section className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Your matchup</h2>
            <Link
              to="/sport/$sportId/scoreboard"
              params={{ sportId: sport }}
              className="text-xs font-bold text-coral underline"
            >
              Full live board
            </Link>
          </div>
          {(() => {
            const e = enrichMatchup(league, myMatchup);
            const homePlace = standings.find((r) => r.team.id === e.home.id)!;
            const awayPlace = standings.find((r) => r.team.id === e.away.id)!;
            return (
              <LiveMatchupCard
                sportId={sport}
                home={e.home}
                away={e.away}
                homePlace={homePlace}
                awayPlace={awayPlace}
                homePts={myMatchup.home.points}
                awayPts={myMatchup.away.points}
                homeProj={e.homeProj}
                awayProj={e.awayProj}
                homeWin={e.homeWin}
                awayWin={e.awayWin}
                progress={e.progress}
                isLive={e.isLive}
                isFinal={e.isFinal}
                matchupId={myMatchup.id}
              />
            );
          })()}
        </section>
      )}

      <section className="mb-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">League pulse</h2>
          <Link
            to="/sport/$sportId/activity"
            params={{ sportId: sport }}
            className="text-xs font-bold text-coral underline"
          >
            See all
          </Link>
        </div>
        <ul className="space-y-2">
          {league.activity.slice(0, 3).map((a) => (
            <li
              key={a.id}
              className="rounded-2xl comic-border bg-white px-3 py-2 text-xs font-bold"
            >
              {a.title}
              <span className="block font-semibold text-ink-muted">{a.body}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {(
          [
            ["/sport/$sportId/scoreboard", "Live scores", "default"],
            ["/sport/$sportId/insights", "League IQ", "sky"],
            ["/sport/$sportId/coach", "Start/Sit", "sky"],
            ["/sport/$sportId/research", "Research", "secondary"],
            ["/sport/$sportId/standings", "Standings", "outline"],
            ["/sport/$sportId/roster", "Lineup", "outline"],
            ["/sport/$sportId/awards", "Awards", "outline"],
            ["/sport/$sportId/fellowship", "Chat", "secondary"],
            ["/sport/$sportId/draft", "Draft", "outline"],
            ["/sport/$sportId/free-agents", "Tokens", "outline"],
            ["/sport/$sportId/commissioner", "Commish", "outline"],
          ] as const
        ).map(([to, label, variant]) => (
          <Button key={to} asChild size="sm" variant={variant as "default"}>
            <Link to={to} params={{ sportId: sport }}>
              {label}
            </Link>
          </Button>
        ))}
      </div>

      <p className="mt-4 text-center text-[11px] font-bold text-ink-muted">
        Built for fellowship · clearer than Yahoo clutter · never a money league
      </p>
    </AppShell>
  );
}
