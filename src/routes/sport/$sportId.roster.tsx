import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { RankAvatar } from "@/components/fantasy/rank-avatar";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { computeStandings, getUserTeam } from "@/lib/fantasy/logic";
import { playerMap } from "@/lib/fantasy/seed";
import {
  canSwapRosterSlots,
  playerEligibleForSlot,
} from "@/lib/fantasy/coach";
import { cn, formatPoints } from "@/lib/utils";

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
  const swapRosterSlots = useFantasyStore((s) => s.swapRosterSlots);
  const applyOptimalLineup = useFantasyStore((s) => s.applyOptimalLineup);
  const meta = SPORTS[sport];
  const path = `/sport/${sport}/roster`;
  const userTeam = getUserTeam(league);
  const standings = computeStandings(league);
  const players = useMemo(() => playerMap(sport), [sport]);
  const [selected, setSelected] = useState<number | null>(null);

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
  const locked = league.lineupsLocked;
  const starters = userTeam.roster
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.slot !== "BN");
  const emptyStarters = starters.filter(({ s }) => !s.playerId).length;
  const bench = userTeam.roster
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.slot === "BN");

  function eligibleTarget(index: number): boolean {
    if (selected === null || selected === index) return false;
    return canSwapRosterSlots(userTeam!.roster, selected, index, players).ok;
  }

  function onSlotClick(index: number) {
    if (locked) {
      toast.error("Lineups are locked by the commissioner");
      return;
    }
    if (selected === null) {
      const slot = userTeam!.roster[index];
      if (!slot?.playerId) {
        toast.message("Empty slot — pick a player first, then tap here");
        return;
      }
      setSelected(index);
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }
    const result = swapRosterSlots(sport, selected, index);
    if (!result.ok) {
      toast.error(result.error ?? "Can’t move there");
      return;
    }
    const from = userTeam!.roster[selected]!;
    const to = userTeam!.roster[index]!;
    const moved = from.playerId ? players.get(from.playerId) : null;
    toast.success(
      moved
        ? `${moved.name} → ${to.slot}`
        : `Swapped into ${to.slot}`,
    );
    setSelected(null);
  }

  function renderSlot(index: number) {
    const slot = userTeam!.roster[index]!;
    const p = slot.playerId ? players.get(slot.playerId) : null;
    const isSelected = selected === index;
    const isTarget = selected !== null && eligibleTarget(index);
    const isBlocked =
      selected !== null && selected !== index && !eligibleTarget(index);

    return (
      <li key={`${slot.slot}-${index}`}>
        <button
          type="button"
          disabled={locked && !isSelected}
          onClick={() => onSlotClick(index)}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-2xl comic-border px-3 py-2.5 text-left transition",
            "bg-white hover:bg-cream/80 active:scale-[0.99]",
            isSelected && "ring-2 ring-sky border-sky bg-sky/15",
            isTarget && "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50",
            isBlocked && selected !== null && "opacity-45",
            locked && "cursor-not-allowed opacity-80",
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={cn(
                "flex h-9 w-11 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold",
                slot.slot === "BN"
                  ? "bg-ink-muted/20 text-ink-muted"
                  : "bg-ink text-cream",
              )}
            >
              {slot.slot}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{p?.name ?? "Empty"}</p>
              <p className="text-xs text-ink-muted">
                {p
                  ? `${p.team} · ${p.position}${p.injury ? ` · ${p.injury}` : ""}`
                  : isTarget
                    ? "Tap to move here"
                    : "—"}
              </p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            {p && (
              <span className="text-xs font-bold text-ink-muted">
                proj {formatPoints(p.projection)}
              </span>
            )}
            {isSelected && (
              <p className="text-[10px] font-bold uppercase text-sky">Selected</p>
            )}
            {isTarget && (
              <p className="text-[10px] font-bold uppercase text-emerald-700">
                Swap
              </p>
            )}
          </div>
        </button>
      </li>
    );
  }

  const selectedPlayer =
    selected !== null && userTeam.roster[selected]?.playerId
      ? players.get(userTeam.roster[selected]!.playerId!)
      : null;

  return (
    <AppShell title="My roster" subtitle={`${userTeam.name} · set your lineup`}>
      <LeagueNav sport={sport} path={path} />

      {!locked && emptyStarters > 0 && (
        <p className="mb-3 rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          {emptyStarters} empty starter slot
          {emptyStarters === 1 ? "" : "s"} — fill before kickoff lock.
        </p>
      )}

      <div className="mb-4 flex items-center gap-3 rounded-3xl comic-border comic-shadow bg-cream p-3">
        <RankAvatar
          place={row.place}
          rankTier={row.rankTier}
          hue={userTeam.avatarHue}
          name={userTeam.name}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold">{userTeam.name}</p>
          <p className="text-sm font-bold text-ink-muted">
            Place #{row.place} · {userTeam.wins}-{userTeam.losses} · PF{" "}
            {formatPoints(userTeam.pointsFor, 0)}
          </p>
          <p className="text-xs font-semibold text-ink-muted">
            {userTeam.roster.length} slots · tap a player, then tap where to put them
          </p>
        </div>
      </div>

      {locked ? (
        <p className="mb-3 rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Lineups are locked — commissioner closed changes for this week.
        </p>
      ) : (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <p className="flex-1 text-xs font-bold text-ink-muted">
            {selectedPlayer
              ? `Moving ${selectedPlayer.name} · green slots are legal · tap again to cancel`
              : "Manual lineup: tap player → tap slot (position rules apply)"}
          </p>
          {selected !== null && (
            <Button type="button" variant="outline" size="sm" onClick={() => setSelected(null)}>
              Cancel
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const r = applyOptimalLineup(sport);
              if (!r.ok) toast.error(r.error ?? "Failed");
              else {
                toast.success("Optimized — you can still tweak manually");
                setSelected(null);
              }
            }}
          >
            Optimize
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/sport/$sportId/coach" params={{ sportId: sport }}>
              Coach tips
            </Link>
          </Button>
        </div>
      )}

      <section className="mb-5">
        <h2 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-ink-muted">
          Starters
        </h2>
        <ul className="space-y-2">{starters.map(({ i }) => renderSlot(i))}</ul>
      </section>

      <section>
        <h2 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-ink-muted">
          Bench
        </h2>
        <ul className="space-y-2">
          {bench.length > 0 ? (
            bench.map(({ i }) => renderSlot(i))
          ) : (
            <li className="rounded-2xl comic-border bg-white px-3 py-2 text-sm font-semibold text-ink-muted">
              No bench slots
            </li>
          )}
        </ul>
      </section>

      {selected !== null && selectedPlayer && (
        <p className="mt-4 text-center text-xs font-semibold text-ink-muted">
          Eligible moves for {selectedPlayer.position}:{" "}
          {userTeam.roster
            .map((s, i) =>
              i !== selected &&
              playerEligibleForSlot(selectedPlayer, s.slot) &&
              canSwapRosterSlots(userTeam.roster, selected, i, players).ok
                ? s.slot
                : null,
            )
            .filter(Boolean)
            .join(", ") || "none right now"}
        </p>
      )}
    </AppShell>
  );
}
