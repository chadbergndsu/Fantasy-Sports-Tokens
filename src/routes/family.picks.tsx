import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { FamilyNav } from "@/components/fantasy/family-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import {
  FAMILY_TEAM_TIE,
  FAMILY_TEAM_WIN,
  activeMember,
  familyPlayerPool,
  weekPick,
  weekStatus,
} from "@/lib/fantasy/family-picks";
import { NFL_TEAM_BY_ID, teamLabel, weekSlate } from "@/lib/fantasy/nfl-slate";
import { cn, formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/family/picks")({
  component: FamilyPicksPage,
});

function FamilyPicksPage() {
  const fam = useFantasyStore((s) => s.familyPicks);
  const setFamilyActiveMember = useFantasyStore((s) => s.setFamilyActiveMember);
  const setFamilyTeamPick = useFantasyStore((s) => s.setFamilyTeamPick);
  const setFamilyPlayerPick = useFantasyStore((s) => s.setFamilyPlayerPick);
  const lockFamilyWeek = useFantasyStore((s) => s.lockFamilyWeek);
  const advanceFamilyWeek = useFantasyStore((s) => s.advanceFamilyWeek);
  const setFamilyWeek = useFantasyStore((s) => s.setFamilyWeek);
  const [query, setQuery] = useState("");
  const week = fam.currentWeek;
  const me = activeMember(fam);
  const myPick = me ? weekPick(me, week) : { teamId: null, playerId: null };
  const status = weekStatus(fam, week);
  const slate = useMemo(() => weekSlate(week), [week]);
  const pool = useMemo(() => familyPlayerPool(), []);
  const pickedPlayer = pool.find((p) => p.id === myPick.playerId);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pool;
    return pool.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.team.toLowerCase().includes(q) ||
        p.position.toLowerCase().includes(q),
    );
  }, [pool, query]);

  if (!fam.joined || !me) {
    return (
      <AppShell title="Weekly picks" subtitle="Start the family league first">
        <FamilyNav />
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-5 text-center">
          <p className="font-display text-lg font-bold">Not started yet</p>
          <Button asChild className="mt-4">
            <Link to="/play/family">Open family lobby</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Pick a team + a player"
      subtitle={`Week ${week} · picking as ${me.displayName}`}
    >
      <FamilyNav />

      <div className="mb-3 flex flex-wrap gap-2">
        {fam.members.map((m) => {
          const p = weekPick(m, week);
          const ready = Boolean(p.teamId && p.playerId);
          return (
            <Button
              key={m.id}
              type="button"
              size="sm"
              variant={fam.activeMemberId === m.id ? "default" : "outline"}
              onClick={() => setFamilyActiveMember(m.id)}
            >
              {m.displayName}
              {ready ? " ✓" : ""}
            </Button>
          );
        })}
      </div>

      <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-amber-100 to-cream p-4">
        <p className="text-[10px] font-bold uppercase text-ink-muted">
          {me.displayName}&apos;s card
        </p>
        <p className="font-display text-xl font-bold">
          {myPick.teamId ? teamLabel(myPick.teamId) : "No team yet"}
          {" · "}
          {pickedPlayer ? `${pickedPlayer.name} (${pickedPlayer.team})` : "No player yet"}
        </p>
        <p className="mt-1 text-xs font-semibold text-ink-muted">
          Team win {FAMILY_TEAM_WIN} pts · tie {FAMILY_TEAM_TIE} · player adds weekly fantasy
          points. Same team or player as someone else is fine.
        </p>

        {status.locked ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => {
                const r = advanceFamilyWeek();
                if (!r.ok) toast.error(r.error);
                else toast.success("Next week — fresh picks");
              }}
            >
              Next week
            </Button>
            {week > 1 && (
              <Button type="button" variant="outline" onClick={() => setFamilyWeek(week - 1)}>
                Prev week
              </Button>
            )}
            <Button asChild variant="secondary">
              <Link to="/family/board">See scores</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={!status.canLock}
              onClick={() => {
                const r = lockFamilyWeek();
                if (!r.ok) toast.error(r.error);
                else toast.success("Week locked — check the board");
              }}
            >
              Lock &amp; score week
            </Button>
            <span className="self-center text-xs font-bold text-ink-muted">
              {status.readyCount}/{status.memberCount} ready
              {status.readyCount < 2 ? " · need 2+" : ""}
            </span>
          </div>
        )}
      </div>

      <h2 className="mb-2 font-display text-lg font-bold">1. Team to win</h2>
      <ul className="mb-6 space-y-2">
        {slate.map((game) => {
          const home = NFL_TEAM_BY_ID[game.home];
          const away = NFL_TEAM_BY_ID[game.away];
          return (
            <li
              key={game.id}
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl comic-border bg-white px-2 py-2"
            >
              <TeamPickButton
                teamId={game.away}
                label={away ? `${away.city} ${away.name}` : game.away}
                abbr={game.away}
                selected={myPick.teamId === game.away}
                locked={status.locked}
                onPick={() => {
                  const r = setFamilyTeamPick(game.away);
                  if (!r.ok) toast.error(r.error);
                }}
              />
              <span className="text-[10px] font-bold text-ink-muted">@</span>
              <TeamPickButton
                teamId={game.home}
                label={home ? `${home.city} ${home.name}` : game.home}
                abbr={game.home}
                selected={myPick.teamId === game.home}
                locked={status.locked}
                onPick={() => {
                  const r = setFamilyTeamPick(game.home);
                  if (!r.ok) toast.error(r.error);
                }}
              />
            </li>
          );
        })}
      </ul>

      <h2 className="mb-2 font-display text-lg font-bold">2. Player</h2>
      <input
        className="mb-3 w-full rounded-2xl comic-border bg-white px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
        placeholder="Search players…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="space-y-2 pb-8">
        {filtered.map((p) => {
          const selected = myPick.playerId === p.id;
          return (
            <li key={p.id}>
              <button
                type="button"
                disabled={status.locked}
                onClick={() => {
                  const r = setFamilyPlayerPick(p.id);
                  if (!r.ok) toast.error(r.error);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-2xl comic-border px-3 py-2.5 text-left transition",
                  selected ? "bg-ink text-cream ring-2 ring-coral" : "bg-white hover:bg-cream",
                  status.locked && "opacity-80",
                )}
              >
                <div>
                  <p className="text-sm font-bold">{p.name}</p>
                  <p
                    className={cn(
                      "text-xs font-semibold",
                      selected ? "text-cream/80" : "text-ink-muted",
                    )}
                  >
                    {p.team} · {p.position}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-xs font-bold",
                    selected ? "text-cream" : "text-ink-muted",
                  )}
                >
                  {selected ? "PICKED" : `proj ${formatPoints(p.projection)}`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}

function TeamPickButton({
  teamId,
  label,
  abbr,
  selected,
  locked,
  onPick,
}: {
  teamId: string;
  label: string;
  abbr: string;
  selected: boolean;
  locked: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={locked}
      onClick={onPick}
      aria-pressed={selected}
      data-team={teamId}
      className={cn(
        "rounded-xl px-2 py-2 text-left text-xs font-bold comic-border",
        selected ? "bg-ink text-cream" : "bg-cream hover:bg-white",
      )}
    >
      <span className="block text-[10px] uppercase opacity-70">{abbr}</span>
      {label}
    </button>
  );
}
