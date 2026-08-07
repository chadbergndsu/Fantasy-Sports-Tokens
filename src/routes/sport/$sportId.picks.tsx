import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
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
import {
  fetchHittersLiveIntel,
  scoringWindowEndingYesterday,
  type MlbPlayerLiveIntel,
} from "@/lib/fantasy/mlb-live";
import { encodeHrPicks, hrShareUrl } from "@/lib/fantasy/hr-share";
import { cn, formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/picks")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
    if (params.sportId !== "mlb") {
      throw redirect({
        to: "/sport/$sportId",
        params: { sportId: params.sportId },
      });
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
  const lockHrWeekLive = useFantasyStore((s) => s.lockHrWeekLive);
  const refreshHrLive = useFantasyStore((s) => s.refreshHrLive);
  const advanceHrWeek = useFantasyStore((s) => s.advanceHrWeek);
  const setHrWeek = useFantasyStore((s) => s.setHrWeek);
  const importHrPicks = useFantasyStore((s) => s.importHrPicks);
  const [query, setQuery] = useState("");
  const [intel, setIntel] = useState<Record<string, MlbPlayerLiveIntel>>({});
  const [loadingIntel, setLoadingIntel] = useState(false);
  const [locking, setLocking] = useState(false);
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [importValue, setImportValue] = useState("");
  const window = useMemo(() => scoringWindowEndingYesterday(), []);

  const week = hr.currentWeek;
  const side = hr.activeSide;
  const myPicks = weekPicks(hr.sides[side], week);
  const status = weekStatus(hr, week);
  const pool = useMemo(() => hrHitterPool(), []);

  const loadIntel = useCallback(async () => {
    setLoadingIntel(true);
    try {
      // Top of board + current picks (fast enough with concurrency)
      const picks = [
        ...weekPicks(hr.sides.chad, week),
        ...weekPicks(hr.sides.john, week),
      ];
      const top = pool.slice(0, 40).map((p) => p.id);
      const ids = [...new Set([...picks, ...top])];
      const players = ids
        .map((id) => pool.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map((p) => ({ id: p.id, team: p.team }));
      const data = await fetchHittersLiveIntel(players, window);
      setIntel((prev) => ({ ...prev, ...data }));
    } catch {
      toast.message("Live MLB intel unavailable — picks still work offline");
    } finally {
      setLoadingIntel(false);
    }
  }, [hr.sides.chad, hr.sides.john, pool, week, window]);

  useEffect(() => {
    if (hr.joined) void loadIntel();
  }, [hr.joined, loadIntel]);

  // Auto-import a buddy's picks when opened via a shared ?hr=<code> link.
  useEffect(() => {
    if (typeof globalThis.window === "undefined") return;
    const search = globalThis.window.location.search;
    const match = /[?&]hr=([^&#]+)/.exec(search);
    if (!match?.[1]) return;
    const res = importHrPicks(match[1]);
    if (res.ok) {
      toast.success(
        `Imported ${res.name}'s ${res.count} pick${res.count === 1 ? "" : "s"} (week ${res.week})`,
      );
    } else {
      toast.error(res.error ?? "Could not import buddy picks");
    }
    const url = new URL(globalThis.window.location.href);
    url.searchParams.delete("hr");
    globalThis.window.history.replaceState({}, "", url.toString());
  }, [importHrPicks]);

  const shareMyPicks = useCallback(async () => {
    const code = encodeHrPicks({
      week,
      side,
      name: hr.sides[side].displayName,
      picks: weekPicks(hr.sides[side], week),
    });
    setShareCode(code);
    const origin =
      typeof globalThis.window !== "undefined"
        ? globalThis.window.location.origin
        : "";
    const url = hrShareUrl(origin, code);
    try {
      await globalThis.navigator?.clipboard?.writeText(url);
      toast.success("Link copied — text it to your buddy");
    } catch {
      toast.message("Copy the code below and send it to your buddy");
    }
  }, [hr.sides, side, week]);

  const importBuddyPicks = useCallback(() => {
    const value = importValue.trim();
    if (!value) return;
    const res = importHrPicks(value);
    if (res.ok) {
      setImportValue("");
      toast.success(
        `Imported ${res.name}'s ${res.count} pick${res.count === 1 ? "" : "s"} (week ${res.week})`,
      );
    } else {
      toast.error(res.error ?? "Could not import buddy picks");
    }
  }, [importValue, importHrPicks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = pool;
    if (q) {
      list = pool.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.team.toLowerCase().includes(q) ||
          p.position.toLowerCase().includes(q),
      );
    }
    // Sort: active with games, then projection; IL last
    return [...list].sort((a, b) => {
      const ia = intel[a.id];
      const ib = intel[b.id];
      const score = (i?: MlbPlayerLiveIntel) => {
        if (!i) return 0;
        if (i.injuryCode === "il") return -100;
        return i.hrsInWindow * 10 + i.gamesInWindow + (i.playedYesterday ? 3 : 0);
      };
      const d = score(ib) - score(ia);
      if (d !== 0) return d;
      return b.projection - a.projection;
    });
  }, [pool, query, intel]);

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
  const result = status.result;

  return (
    <AppShell
      title="Pick 3 hitters"
      subtitle={`${meta.emoji} Week ${week} · real HRs · IL + schedule aware`}
    >
      <LeagueNav sport={sport} path={path} />

      <div className="mb-3 rounded-2xl comic-border bg-sky/15 px-3 py-2 text-xs font-semibold text-ink-muted">
        Scoring window: <strong>{window.start}</strong> → <strong>{window.end}</strong>{" "}
        (7 days ending yesterday). Injuries + games played come from MLB Stats API.
        {loadingIntel ? " · Loading live intel…" : ""}
      </div>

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
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={loadingIntel}
          onClick={() => void loadIntel()}
        >
          Refresh intel
        </Button>
      </div>

      <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-r from-amber-100 to-cream p-4">
        <p className="text-[10px] font-bold uppercase text-ink-muted">
          Picking as {me.displayName}
        </p>
        <p className="font-display text-xl font-bold">
          {myPicks.length}/{HR_PICKS_PER_WEEK} hitters selected
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {myPicks.length === 0 && (
            <li className="text-sm font-bold text-ink-muted">No picks yet</li>
          )}
          {myPicks.map((id) => {
            const p = pool.find((x) => x.id === id);
            const live = intel[id];
            const det = result?.details?.[id];
            const showHrs = det?.hrs ?? live?.hrsInWindow;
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
                  {p?.name ?? id}
                  {typeof showHrs === "number" ? ` ${showHrs}HR` : ""} ×
                </button>
              </li>
            );
          })}
        </ul>

        {!status.locked && myPicks.length === HR_PICKS_PER_WEEK && (
          <div className="mt-3 rounded-2xl bg-white/70 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" onClick={() => void shareMyPicks()}>
                Share my 3 picks
              </Button>
              <span className="text-xs font-semibold text-ink-muted">
                Send the link so {me.displayName === "Chad" ? "John" : "Chad"} can
                pick on their own phone.
              </span>
            </div>
            {shareCode && (
              <p className="mt-2 break-all rounded-xl bg-ink/90 px-3 py-2 font-mono text-[11px] font-bold text-cream">
                {shareCode}
              </p>
            )}
          </div>
        )}

        {status.locked && result ? (
          <div className="mt-3 rounded-2xl bg-white/80 px-3 py-2 text-sm font-bold">
            Week locked · {hr.sides.chad.displayName} {result.chadTotal} HR —{" "}
            {hr.sides.john.displayName} {result.johnTotal} HR
            <span className="mt-1 block text-xs font-semibold text-ink-muted">
              Source: {result.source ?? "sim"}
              {result.window
                ? ` · ${result.window.start} → ${result.window.end}`
                : ""}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  const r = await refreshHrLive();
                  if (!r.ok) toast.error(r.error);
                  else toast.success(`Updated from MLB (${r.source})`);
                }}
              >
                Refresh live HRs
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const r = advanceHrWeek();
                  if (!r.ok) toast.error(r.error);
                  else toast.success("Next week — pick fresh mashers");
                }}
              >
                Next week
              </Button>
              {week > 1 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setHrWeek(week - 1)}
                >
                  Prev week
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={!status.chadReady || !status.johnReady || locking}
              onClick={async () => {
                setLocking(true);
                try {
                  const r = await lockHrWeekLive();
                  if (!r.ok) toast.error(r.error ?? "Need both sides at 3 picks");
                  else
                    toast.success(
                      `Locked (${r.source === "live" ? "real MLB HRs" : r.source === "partial" ? "live + zeros for gaps" : r.source})`,
                    );
                } finally {
                  setLocking(false);
                }
              }}
            >
              {locking ? "Scoring…" : "Lock & score (live MLB)"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!status.chadReady || !status.johnReady || locking}
              onClick={async () => {
                setLocking(true);
                try {
                  const r = await lockHrWeekLive({ offlineSim: true });
                  if (!r.ok) toast.error(r.error);
                  else toast.message("Locked with offline sim (not real MLB)");
                } finally {
                  setLocking(false);
                }
              }}
            >
              Offline sim lock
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

      {oppPicks.length > 0 && status.locked && (
        <div className="mb-4 rounded-2xl comic-border bg-white px-3 py-2">
          <p className="text-[10px] font-bold uppercase text-ink-muted">
            {opp.displayName}&apos;s picks (revealed after lock)
          </p>
          <p className="text-sm font-bold">
            {oppPicks
              .map((id) => {
                const n = pool.find((p) => p.id === id)?.name ?? id;
                const hrs = result?.details?.[id]?.hrs ?? intel[id]?.hrsInWindow;
                return typeof hrs === "number" ? `${n} (${hrs}HR)` : n;
              })
              .join(" · ")}
          </p>
        </div>
      )}
      {oppPicks.length > 0 && !status.locked && (
        <p className="mb-4 text-xs font-semibold text-ink-muted">
          {opp.displayName}: {oppPicks.length}/3 picks ready
          {status.johnReady && status.chadReady
            ? " — lock to reveal"
            : " (hidden until lock)"}
        </p>
      )}

      <div className="mb-4 rounded-2xl comic-border bg-sky/10 px-3 py-3">
        <p className="text-[10px] font-bold uppercase text-ink-muted">
          Play across two phones
        </p>
        <p className="mt-0.5 text-xs font-semibold text-ink-muted">
          Paste the code or link your buddy sent to import their 3 picks.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            className="min-w-0 flex-1 rounded-2xl comic-border bg-white px-3 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-sky"
            placeholder="Paste buddy's code or link…"
            value={importValue}
            onChange={(e) => setImportValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") importBuddyPicks();
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!importValue.trim()}
            onClick={importBuddyPicks}
          >
            Import picks
          </Button>
        </div>
      </div>

      <input
        className="mb-3 w-full rounded-2xl comic-border bg-white px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
        placeholder="Search hitters…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <ul className="space-y-2 pb-8">
        {filtered.map((p) => {
          const selected = myPicks.includes(p.id);
          const i = intel[p.id];
          const detail = result?.details?.[p.id];
          const il = i?.injuryCode === "il" || detail?.injuryCode === "il";
          const hrs = detail?.hrs ?? i?.hrsInWindow;
          const games = detail?.games ?? i?.gamesInWindow;
          const yHR = detail?.hrsYesterday ?? i?.hrsYesterday;
          const teamG = detail?.teamGamesInWindow ?? i?.teamGamesInWindow;

          return (
            <li key={p.id}>
              <button
                type="button"
                disabled={status.locked || (!selected && myPicks.length >= 3)}
                onClick={() => {
                  if (il && !selected) {
                    toast.message(`${p.name} is on the IL — you can still pick (likely 0 HR)`);
                  }
                  const r = toggleHrPick(p.id);
                  if (!r.ok) toast.error(r.error);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-2xl comic-border px-3 py-2.5 text-left transition",
                  selected
                    ? "bg-ink text-cream ring-2 ring-coral"
                    : "bg-white hover:bg-cream",
                  il && !selected && "opacity-70 border-dashed",
                  status.locked && "opacity-80",
                )}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {p.name}{" "}
                    {il && (
                      <span className="rounded bg-coral-soft px-1.5 py-0.5 text-[10px] font-bold text-coral">
                        IL
                      </span>
                    )}
                  </p>
                  <p
                    className={cn(
                      "text-xs font-semibold",
                      selected ? "text-cream/80" : "text-ink-muted",
                    )}
                  >
                    {p.team} · {p.position}
                    {typeof hrs === "number" ? ` · ${hrs} HR / ${games ?? 0} G in window` : ""}
                    {typeof yHR === "number" && (i?.playedYesterday || detail?.playedYesterday)
                      ? ` · yday ${yHR} HR`
                      : teamG === 0 && i
                        ? " · team off"
                        : ""}
                  </p>
                  {(i?.note || detail?.note) && (
                    <p
                      className={cn(
                        "text-[10px] font-semibold",
                        selected ? "text-cream/70" : "text-coral",
                      )}
                    >
                      {detail?.note ?? i?.note}
                    </p>
                  )}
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
