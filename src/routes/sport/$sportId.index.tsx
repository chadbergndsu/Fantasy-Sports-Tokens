import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings, getUserTeam, weekMatchups } from "@/lib/fantasy/logic";
import { enrichMatchup } from "@/lib/fantasy/live";
import { insightForTeam } from "@/lib/fantasy/insights";
import { LiveMatchupCard } from "@/components/fantasy/live-matchup-card";
import { RANK_META } from "@/lib/fantasy/rank-icons";
import { weekPicks, weekStatus } from "@/lib/fantasy/hr-derby";

export const Route = createFileRoute("/sport/$sportId/")({
  component: SportHomePage,
});

function HrHome() {
  const hr = useFantasyStore((s) => s.hrDerby);
  const path = "/sport/mlb";
  const week = hr.currentWeek;
  const status = weekStatus(hr, week);

  if (!hr.joined) {
    return (
      <AppShell title="Home Run League" subtitle="Chad vs John · pick 3 · most HRs">
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-5 text-center">
          <p className="text-5xl" aria-hidden>
            💥
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold">Join the derby</h2>
          <p className="mt-1 text-sm font-semibold text-ink-muted">
            Each week you and John pick three hitters. Whoever&apos;s guys mash more bombs wins.
          </p>
          <Button asChild className="mt-4 w-full">
            <Link to="/play/mlb">I&apos;m Chad or John</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Home Run League"
      subtitle={`Week ${week} of ${hr.totalWeeks} · ${hr.sides[hr.activeSide].displayName}'s turn`}
    >
      <LeagueNav sport="mlb" path={path} />

      <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-amber-100 to-sky/30 p-4">
        <p className="text-[10px] font-bold uppercase text-ink-muted">Season series</p>
        <p className="font-display text-2xl font-bold">
          {hr.sides.chad.displayName} {hr.season.chadWins} — {hr.season.johnWins}{" "}
          {hr.sides.john.displayName}
        </p>
        <p className="text-sm font-bold text-ink-muted">
          Total HRs: {hr.sides.chad.displayName} {hr.season.chadHrs} ·{" "}
          {hr.sides.john.displayName} {hr.season.johnHrs}
          {hr.season.ties ? ` · ${hr.season.ties} ties` : ""}
        </p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2">
        {(["chad", "john"] as const).map((id) => {
          const n = weekPicks(hr.sides[id], week).length;
          return (
            <div key={id} className="rounded-2xl comic-border bg-white px-3 py-2">
              <p className="text-xs font-bold text-ink-muted">{hr.sides[id].displayName}</p>
              <p className="font-display text-lg font-bold">
                {n}/3 picks
                {status.locked ? " · locked" : ""}
              </p>
            </div>
          );
        })}
      </div>

      {status.locked && status.result && (
        <div className="mb-4 rounded-3xl comic-border bg-ink px-4 py-3 text-cream">
          <p className="text-[10px] font-bold uppercase opacity-80">Week {week} result</p>
          <p className="font-display text-xl font-bold">
            {status.result.chadTotal} — {status.result.johnTotal}
          </p>
          <p className="text-sm font-semibold opacity-90">
            {status.result.chadTotal === status.result.johnTotal
              ? "Tie — both bombed equal"
              : status.result.chadTotal > status.result.johnTotal
                ? `${hr.sides.chad.displayName} takes the week`
                : `${hr.sides.john.displayName} takes the week`}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button asChild>
          <Link to="/sport/$sportId/picks" params={{ sportId: "mlb" }}>
            Pick 3 hitters
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/sport/$sportId/scoreboard" params={{ sportId: "mlb" }}>
            HR board
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/twin">3D digital twin</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/play/mlb">Switch Chad / John</Link>
        </Button>
        <Button asChild variant="outline" className="col-span-2">
          <Link to="/sport/$sportId/fellowship" params={{ sportId: "mlb" }}>
            Fellowship chat
          </Link>
        </Button>
      </div>
    </AppShell>
  );
}

function ClassicSportHome({ sport }: { sport: "nfl" | "cfb" }) {
  const meta = SPORTS[sport];
  const league = useFantasyStore((s) => s.leagues[sport]);
  const joinLeague = useFantasyStore((s) => s.joinLeague);
  const setLastSport = useFantasyStore((s) => s.setLastSport);
  const [code, setCode] = useState(league.code);
  const path = `/sport/${sport}`;

  if (!league.joined) {
    return (
      <AppShell title={`Join ${meta.shortName}`} subtitle={meta.tagline}>
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-5">
          <p className="text-5xl" aria-hidden>
            {meta.emoji}
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold">{league.name}</h2>
          <p className="mt-1 text-sm font-semibold text-ink-muted">
            {league.seasonYear} season · {league.phase} · {meta.scoringLabel}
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
    (m) => m.home.teamId === userTeam?.id || m.away.teamId === userTeam?.id,
  );

  return (
    <AppShell
      title={league.name}
      subtitle={`${league.seasonYear} · ${league.phase} · Week ${league.currentWeek} of ${league.totalWeeks}`}
    >
      <LeagueNav sport={sport} path={path} />

      {(league.phase === "preseason" || league.draft.status !== "complete") && (
        <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-sky/30 to-cream p-4">
          <p className="text-[10px] font-bold uppercase text-ink-muted">Season prep</p>
          <p className="font-display text-lg font-bold">
            {league.draft.status === "idle"
              ? "Undrafted — claim seats, then draft"
              : league.draft.status === "live"
                ? "Draft is live"
                : "Draft complete — set lineups for Week 1"}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link to="/sport/$sportId/draft" params={{ sportId: sport }}>
                Draft room
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/sport/$sportId/ready" params={{ sportId: sport }}>
                Ready checklist
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/sport/$sportId/commissioner" params={{ sportId: sport }}>
                Commish tools
              </Link>
            </Button>
          </div>
        </div>
      )}

      {league.commissionerNote && (
        <div className="mb-4 rounded-3xl comic-border comic-shadow bg-amber-50 p-3">
          <p className="text-[10px] font-bold uppercase text-ink-muted">Commissioner</p>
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
              {RANK_META[userRow.rankTier].emoji} {RANK_META[userRow.rankTier].label} ·{" "}
              {userTeam.beaconTokens} tokens
              {league.lineupsLocked ? " · LOCKED" : ""}
            </p>
            {userInsight && (
              <p className="mt-1 text-xs font-semibold text-ink-muted">
                Elo {userInsight.elo} · {userInsight.luckLabel}
              </p>
            )}
          </div>
        </div>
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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {(
          [
            ["/sport/$sportId/scoreboard", "Live scores", "default"],
            ["/sport/$sportId/insights", "League IQ", "sky"],
            ["/sport/$sportId/coach", "Start/Sit", "sky"],
            ["/sport/$sportId/roster", "Lineup", "outline"],
            ["/sport/$sportId/standings", "Standings", "outline"],
            ["/sport/$sportId/fellowship", "Chat", "secondary"],
          ] as const
        ).map(([to, label, variant]) => (
          <Button key={to} asChild size="sm" variant={variant as "default"}>
            <Link to={to} params={{ sportId: sport }}>
              {label}
            </Link>
          </Button>
        ))}
      </div>
    </AppShell>
  );
}

function SportHomePage() {
  const { sportId } = Route.useParams();
  if (!isSportId(sportId)) return null;
  if (sportId === "mlb") return <HrHome />;
  return <ClassicSportHome sport={sportId} />;
}
