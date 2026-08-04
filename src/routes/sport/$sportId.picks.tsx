import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import {
  HR_PICKS_PER_WEEK,
  hrHitterPool,
  weekPicks,
  weekStatus,
} from "@/lib/fantasy/hr-derby";
import { cn, formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/picks")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
    if (params.sportId !== "mlb") {
      throw redirect({ to: "/sport/$sportId", params: { sportId: params.sportId } });
    }
  },
  component: HrPicksPage,
});

function HrPicksPage() {
  const sport = "mlb";
  const path = `/sport/${sport}/picks`;
  const meta = SPORTS.mlb;
  const hr = useFantasyStore((s) => s.hrDerby);
  const toggleHrPick = useFantasyStore((s) => s.toggleHrPick);
  const setHrActiveSide = useFantasyStore((s) => s.setHrActiveSide);
  const lockHrWeek = useFantasyStore((s) => s.lockHrWeek);
  const advanceHrWeek = useFantasyStore((s) => s.advanceHrWeek);
  const [query, setQuery] = useState("");

  const week = hr.currentWeek;
  const side = hr.activeSide;
  const myPicks = weekPicks(hr.sides[side], week);
  const status = weekStatus(hr, week);
  const pool = useMemo(() => hrHitterPool(), []);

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

  if (!hr.joined) {
    return (
      <AppShell title="Pick 3" subtitle="Join the Home Run League first">
        <LeagueNav sport={sport} path={path} />
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-5 text-center">
          <p className="font-display text-lg font-bold">Not in yet</p>
          <Button asChild className="mt-4">
            <Link to="/play/mlb">Join as Chad or John</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const me = hr.sides[side];
  const oppId = side === "chad" ? "john" : "chad";
  const opp = hr.sides[oppId];
  const oppPicks = weekPicks(opp, week);

  return (
    <AppShell
      title="Pick 3 hitters"
      subtitle={`${meta.emoji} Week ${week} · most home runs wins`}
    >
      <LeagueNav sport={sport} path={path} />

      <div className="mb-4 flex flex-wrap gap-2">
        {(["chad", "john"] as const).map((id) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={side === id ? "default" : "outline"}
            onClick={() => setHrActiveSide(id)}
          >
            {hr.sides[id].displayName}
            {weekPicks(hr.sides[id], week).length === HR_PICKS_PER_WEEK
              ? " ✓"
              : ` (${weekPicks(hr.sides[id], week).length}/3)`}
          </Button>
        ))}
      </div>

      <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-amber-100 to-cream p-4">
        <p className="text-[10px] font-bold uppercase text-ink-muted">
          Picking as {me.displayName}
        </p>
        <p className="font-display text-xl font-bold">
          {myPicks.length}/{HR_PICKS_PER_WEEK} hitters selected
        </p>
        <p className="mt-1 text-xs font-semibold text-ink-muted">
          Tap a name to add or remove. Same hitter can be on both sides — you each score their HRs.
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {myPicks.length === 0 && (
            <li className="text-sm font-bold text-ink-muted">No picks yet</li>
          )}
          {myPicks.map((id) => {
            const p = pool.find((x) => x.id === id);
            return (
              <li key={id}>
                <button
                  type="button"
                  disabled={status.locked}
                  onClick={() => {
                    const r = toggleHrPick(id);
                    if (!r.ok) toast.error(r.error);
                  }}
                  className="rounded-full comic-border bg-ink px-3 py-1 text-xs font-bold text-cream"
                >
                  {p?.name ?? id} ×
                </button>
              </li>
            );
          })}
        </ul>

        {status.locked && status.result ? (
          <div className="mt-3 rounded-2xl bg-white/80 px-3 py-2 text-sm font-bold">
            Week locked · {hr.sides.chad.displayName} {status.result.chadTotal} HR —{" "}
            {hr.sides.john.displayName} {status.result.johnTotal} HR
            <Button
              type="button"
              size="sm"
              className="mt-2 w-full"
              onClick={() => {
                advanceHrWeek();
                toast.success("Next week — pick fresh mashers");
              }}
            >
              Next week
            </Button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={!status.chadReady || !status.johnReady}
              onClick={() => {
                const r = lockHrWeek();
                if (!r.ok) toast.error(r.error ?? "Need both sides at 3 picks");
                else toast.success("Week locked — bombs away!");
              }}
            >
              Lock & score week
            </Button>
            {!status.chadReady && (
              <span className="text-xs font-bold text-coral">Chad needs 3</span>
            )}
            {!status.johnReady && (
              <span className="text-xs font-bold text-coral">John needs 3</span>
            )}
          </div>
        )}
      </div>

      {oppPicks.length > 0 && (
        <div className="mb-4 rounded-2xl comic-border bg-white px-3 py-2">
          <p className="text-[10px] font-bold uppercase text-ink-muted">
            {opp.displayName}&apos;s picks {status.locked ? "(final)" : "(visible for buddy play)"}
          </p>
          <p className="text-sm font-bold">
            {oppPicks
              .map((id) => pool.find((p) => p.id === id)?.name ?? id)
              .join(" · ")}
          </p>
          {status.locked && status.result && (
            <p className="text-xs font-semibold text-ink-muted">
              {oppPicks
                .map((id) => {
                  const n = pool.find((p) => p.id === id)?.name ?? id;
                  return `${n} ${status.result!.playerHrs[id] ?? 0}`;
                })
                .join(" · ")}
            </p>
          )}
        </div>
      )}

      <input
        className="mb-3 w-full rounded-2xl comic-border bg-white px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
        placeholder="Search hitters…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <ul className="space-y-2 pb-8">
        {filtered.map((p) => {
          const selected = myPicks.includes(p.id);
          const hrs = status.result?.playerHrs[p.id];
          return (
            <li key={p.id}>
              <button
                type="button"
                disabled={status.locked || (!selected && myPicks.length >= 3)}
                onClick={() => {
                  const r = toggleHrPick(p.id);
                  if (!r.ok) toast.error(r.error);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-2xl comic-border px-3 py-2.5 text-left transition",
                  selected
                    ? "bg-ink text-cream ring-2 ring-coral"
                    : "bg-white hover:bg-cream",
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
                    {typeof hrs === "number" ? ` · ${hrs} HR this week` : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "text-xs font-bold",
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
