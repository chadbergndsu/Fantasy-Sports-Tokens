import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { onTheClockTeamId } from "@/lib/fantasy/draft-live";
import { allPlayers } from "@/lib/fantasy/seed";
import { useBeaconRoom } from "@/lib/fantasy/use-beacon-room";
import { makeRoomId } from "@/lib/fantasy/room-protocol";
import { DraftBoardPreview } from "@/components/fantasy/draft-board-preview";
import type { League } from "@/lib/fantasy/types";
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
  const profile = useFantasyStore((s) => s.profile);
  const clockHost = useFantasyStore((s) =>
    sport === "nfl" || sport === "cfb" ? Boolean(s.draftClockHost[sport]) : true,
  );
  const startLiveDraft = useFantasyStore((s) => s.startLiveDraft);
  const draftTick = useFantasyStore((s) => s.draftTick);
  const makeDraftPick = useFantasyStore((s) => s.makeDraftPick);
  const claimTeam = useFantasyStore((s) => s.claimTeam);
  const applyRemoteLeague = useFantasyStore((s) => s.applyRemoteLeague);
  const setDraftClockHost = useFantasyStore((s) => s.setDraftClockHost);
  const pauseDraft = useFantasyStore((s) => s.pauseDraft);
  const resumeDraft = useFantasyStore((s) => s.resumeDraft);
  const extendDraftClock = useFantasyStore((s) => s.extendDraftClock);
  const path = `/sport/${sport}/draft`;
  const meta = SPORTS[sport];

  const [roomId, setRoomId] = useState(() => makeRoomId(sport, "hall"));
  const [roomOn, setRoomOn] = useState(false);
  const [joinCode, setJoinCode] = useState(roomId);

  const onRemote = useCallback(
    (remote: League) => {
      const r = applyRemoteLeague(sport, remote);
      if (r.ok) toast.message("Room synced");
    },
    [applyRemoteLeague, sport],
  );

  const room = useBeaconRoom({
    sport,
    displayName: profile.displayName,
    enabled: roomOn && (sport === "nfl" || sport === "cfb"),
    roomId: roomOn ? roomId : null,
    onRemoteLeague: onRemote,
  });

  const push = useCallback(() => {
    const L = useFantasyStore.getState().leagues[sport];
    room.pushLeague(L);
  }, [room, sport]);

  useEffect(() => {
    if (league.draft.status !== "live") return;
    if (!clockHost) return;
    const id = window.setInterval(() => {
      draftTick(sport);
      if (roomOn && room.status === "live") {
        const L = useFantasyStore.getState().leagues[sport];
        room.pushLeague(L);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [league.draft.status, sport, draftTick, roomOn, room, clockHost]);

  const clockTeamId = onTheClockTeamId(league.draft);
  const clockTeam = league.teams.find((t) => t.id === clockTeamId);
  const players = useMemo(() => allPlayers(sport), [sport]);
  const playerById = useMemo(
    () => new Map(players.map((p) => [p.id, p])),
    [players],
  );
  const humanSeats = useMemo(
    () => new Set(league.draft.humanSeatIds ?? []),
    [league.draft.humanSeatIds],
  );

  const available = useMemo(() => {
    return players
      .filter((p) => league.freeAgents.includes(p.id))
      .sort((a, b) => b.projection - a.projection);
  }, [players, league.freeAgents]);

  const isUserTurn = Boolean(
    clockTeam?.isUser && league.draft.status === "live",
  );

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Live draft"
      subtitle={`${meta.emoji} Snake draft · ${league.draft.secondsPerPick}s · ${clockHost ? "you hold clock" : "clock on another phone"}`}
    >
      <LeagueNav sport={sport} path={path} />

      {!league.joined ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Join the league to run the draft board.
        </p>
      ) : (
        <>
          {(sport === "nfl" || sport === "cfb") && (
            <section className="mb-4 rounded-3xl comic-border comic-shadow bg-ink px-4 py-3 text-cream">
              <p className="font-display text-sm font-bold">Multi-phone room</p>
              <p className="text-xs font-semibold opacity-90">
                {room.available
                  ? `Host ${room.host} · status ${room.status} · ${room.peers.length} connected`
                  : "No VITE_PARTYKIT_HOST — pass-the-phone + export still work. Deploy partykit to enable live sync."}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  className="rounded-xl comic-border bg-cream px-2 py-1.5 font-mono text-xs font-bold text-ink outline-none"
                  value={joinCode}
                  onChange={(e) =>
                    setJoinCode(e.target.value.trim().toLowerCase())
                  }
                  placeholder="nfl-hall"
                />
                <Button
                  size="sm"
                  type="button"
                  variant={roomOn ? "secondary" : "sky"}
                  disabled={!room.available}
                  onClick={() => {
                    if (roomOn) {
                      setRoomOn(false);
                      toast.message("Left room");
                      return;
                    }
                    setRoomId(joinCode || makeRoomId(sport));
                    setRoomOn(true);
                    toast.success(`Joining ${joinCode || roomId}`);
                    window.setTimeout(() => push(), 500);
                  }}
                >
                  {roomOn ? "Leave room" : "Join / host room"}
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/sport/$sportId/ready" params={{ sportId: sport }}>
                    Ready checklist
                  </Link>
                </Button>
              </div>
              {room.error && (
                <p className="mt-1 text-xs font-bold text-coral-soft">
                  {room.error}
                </p>
              )}
              {room.peers.length > 0 && (
                <p className="mt-1 text-[11px] font-semibold opacity-80">
                  Peers: {room.peers.map((p) => p.name).join(", ")}
                </p>
              )}
            </section>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-3xl comic-border comic-shadow bg-cream p-4">
            <div className="flex-1">
              <p className="font-display text-sm font-bold uppercase text-ink-muted">
                Status: {league.draft.status}
                {league.draft.paused ? " · paused" : ""}
              </p>
              {league.draft.status === "live" ? (
                <>
                  <p className="font-display text-2xl font-bold">
                    Pass the phone →{" "}
                    {clockTeam?.ownerName ?? clockTeam?.name ?? "—"}
                  </p>
                  <p className="text-sm font-bold text-ink-muted">
                    {clockTeam?.name}
                    {clockTeam?.isUser
                      ? " · your seat"
                      : humanSeats.has(clockTeamId ?? "")
                        ? " · human seat"
                        : " · CPU"}{" "}
                    · Pick #{league.draft.pickIndex + 1} /{" "}
                    {league.draft.pickQueue.length}
                  </p>
                </>
              ) : league.draft.status === "complete" ? (
                <p className="font-display text-xl font-bold">
                  Draft complete · {league.draft.picks.length} picks in the
                  archive
                </p>
              ) : (
                <p className="font-display text-xl font-bold">
                  Draft not started
                </p>
              )}
            </div>
            <div
              className={cn(
                "flex h-20 w-20 flex-col items-center justify-center rounded-full comic-border comic-shadow font-display",
                league.draft.status === "live"
                  ? "bg-coral text-white"
                  : "bg-white text-ink",
              )}
            >
              <span className="text-3xl font-bold tabular-nums">
                {league.draft.status === "live"
                  ? league.draft.secondsLeft
                  : "—"}
              </span>
              <span className="text-[10px] font-bold uppercase">sec</span>
            </div>
            <Button
              type="button"
              variant={league.draft.status === "live" ? "outline" : "default"}
              onClick={() => {
                if (
                  league.draft.status === "live" &&
                  !window.confirm(
                    "Restart live draft? Rosters clear and tokens reset.",
                  )
                ) {
                  return;
                }
                startLiveDraft(sport);
                toast.success("Live snake draft started!");
                window.setTimeout(() => push(), 100);
              }}
            >
              {league.draft.status === "live"
                ? "Restart draft"
                : "Start live draft"}
            </Button>
          </div>

          {(sport === "nfl" || sport === "cfb") &&
            league.draft.status === "live" && (
              <div className="mb-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={clockHost ? "default" : "outline"}
                  onClick={() => {
                    setDraftClockHost(sport, !clockHost);
                    toast.message(
                      !clockHost
                        ? "This phone holds the draft clock"
                        : "Clock released — enable on one phone only",
                    );
                  }}
                >
                  {clockHost ? "Holding clock" : "Take clock"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (league.draft.paused) {
                      const r = resumeDraft(sport);
                      if (r.ok) {
                        toast.message("Draft resumed");
                        window.setTimeout(() => push(), 50);
                      }
                    } else {
                      const r = pauseDraft(sport);
                      if (r.ok) {
                        toast.message("Draft paused");
                        window.setTimeout(() => push(), 50);
                      }
                    }
                  }}
                >
                  {league.draft.paused ? "Resume" : "Pause"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const r = extendDraftClock(sport, 30);
                    if (r.ok) {
                      toast.message("+30s on the clock");
                      window.setTimeout(() => push(), 50);
                    }
                  }}
                >
                  +30s
                </Button>
              </div>
            )}

          {league.draft.status === "complete" && (
            <div className="mb-4 flex flex-wrap gap-2 rounded-3xl comic-border comic-shadow bg-sky/20 p-4">
              <p className="w-full font-display text-sm font-bold">
                Next: set Week 1 lineups before kickoff
              </p>
              <Button asChild>
                <Link
                  to="/sport/$sportId/roster"
                  params={{ sportId: sport }}
                >
                  Set my lineup
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/sport/$sportId/ready" params={{ sportId: sport }}>
                  Ready checklist
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link
                  to="/sport/$sportId/scoreboard"
                  params={{ sportId: sport }}
                >
                  Scoreboard
                </Link>
              </Button>
            </div>
          )}

          {(sport === "nfl" || sport === "cfb") && (
            <DraftBoardPreview
              sport={sport}
              teams={league.teams}
              draft={league.draft}
              maxRounds={league.draft.status === "complete" ? 2 : 4}
            />
          )}

          {(sport === "nfl" || sport === "cfb") &&
            league.draft.status !== "complete" && (
              <section className="mb-4 rounded-3xl comic-border comic-shadow bg-sky/20 p-4">
                <p className="font-display text-sm font-bold">
                  Pass-the-phone seats
                </p>
                <p className="text-xs font-semibold text-ink-muted">
                  Tap your seat when you&apos;re on the clock. Claim keeps Ready
                  names — it does not rename.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {league.teams.map((t) => (
                    <Button
                      key={t.id}
                      size="sm"
                      type="button"
                      variant={
                        t.isUser
                          ? "default"
                          : t.id === clockTeamId
                            ? "sky"
                            : "outline"
                      }
                      onClick={() => {
                        const r = claimTeam(sport, t.id);
                        if (r.ok) {
                          toast.success(
                            `${t.ownerName} — seat claimed on this phone`,
                          );
                          window.setTimeout(() => push(), 50);
                        } else toast.error(r.error);
                      }}
                    >
                      {t.ownerName}
                      {humanSeats.has(t.id) ? " · human" : ""}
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
                        else {
                          toast.message(`Drafted ${p.name}`);
                          window.setTimeout(() => push(), 50);
                        }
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
            <h2 className="mb-2 font-display text-lg font-bold">
              Pick archive
            </h2>
            <ol className="space-y-1 rounded-3xl comic-border comic-shadow bg-white p-3">
              {[...league.draft.picks]
                .reverse()
                .slice(0, 30)
                .map((pick) => {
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
                        <span className="text-[10px] font-bold uppercase text-ink-muted">
                          auto
                        </span>
                      )}
                    </li>
                  );
                })}
              {league.draft.picks.length === 0 && (
                <li className="text-sm font-semibold text-ink-muted">
                  No picks yet.
                </li>
              )}
            </ol>
          </section>
        </>
      )}
    </AppShell>
  );
}
