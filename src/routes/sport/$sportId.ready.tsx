import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { WeekMatchupStrip } from "@/components/fantasy/week-matchup-strip";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { footballSeasonReady } from "@/lib/fantasy/ready";
import {
  NFL_2026,
  CFB_2026,
  lockCountdownBlurb,
} from "@/lib/fantasy/season";
import { roomEnabled } from "@/lib/fantasy/room-protocol";
import {
  readStoredCommishHash,
  verifyCommishPin,
} from "@/lib/fantasy/commish";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/ready")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
    if (params.sportId === "mlb") throw redirect({ to: "/sport/$sportId", params: { sportId: "mlb" } });
  },
  component: ReadyPage,
});

function ReadyPage() {
  const { sportId } = Route.useParams();
  const sport = sportId === "cfb" ? "cfb" : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const setTeamOwner = useFantasyStore((s) => s.setTeamOwner);
  const syncWeekFromCalendar = useFantasyStore((s) => s.syncWeekFromCalendar);
  const startSeason = useFantasyStore((s) => s.startSeason);
  const joinLeague = useFantasyStore((s) => s.joinLeague);
  const applyCalendarLock = useFantasyStore((s) => s.applyCalendarLock);
  const path = `/sport/${sport}/ready`;
  const meta = SPORTS[sport];
  const cal = sport === "nfl" ? NFL_2026 : CFB_2026;
  const ready = useMemo(() => footballSeasonReady(league), [league]);
  const [names, setNames] = useState<Record<string, string>>(() =>
    Object.fromEntries(league.teams.map((t) => [t.id, t.ownerName])),
  );
  const [pin, setPin] = useState("");

  useEffect(() => {
    if (!league.joined) return;
    const r = applyCalendarLock(sport);
    if (r.ok && r.applied) {
      toast.message("Lineups auto-locked for kickoff window");
    }
  }, [league.joined, league.currentWeek, sport, applyCalendarLock]);

  if (!isSportId(sportId) || sportId === "mlb") return null;

  return (
    <AppShell
      title="Season ready"
      subtitle={`${meta.emoji} ${league.seasonYear} checklist · ${ready.blurb}`}
    >
      <LeagueNav sport={sport} path={path} />

      <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-coral/20 to-cream p-4">
        <p className="text-[10px] font-bold uppercase text-ink-muted">Kickoff readiness</p>
        <p className="font-display text-3xl font-bold">{ready.score}%</p>
        <p className="text-sm font-semibold text-ink-muted">
          Draft {cal.draftNightHint} · Week 1 {cal.kickoffLabel}
        </p>
        <div className="mt-3 h-3 overflow-hidden rounded-full comic-border bg-white">
          <div
            className="h-full bg-coral transition-all"
            style={{ width: `${ready.score}%` }}
          />
        </div>
      </div>

      <ul className="mb-5 space-y-2">
        {ready.items.map((item) => (
          <li
            key={item.id}
            className={cn(
              "rounded-2xl comic-border px-3 py-2",
              item.done ? "bg-sky/30" : "bg-white",
            )}
          >
            <p className="text-sm font-bold">
              {item.done ? "✓" : "○"} {item.label}
            </p>
            <p className="text-xs font-semibold text-ink-muted">{item.hint}</p>
          </li>
        ))}
      </ul>

      {!league.joined ? (
        <Button
          type="button"
          onClick={() => {
            const r = joinLeague(sport, league.code);
            if (r.ok) toast.success("Joined — name your managers");
            else toast.error(r.error);
          }}
        >
          Join {league.code}
        </Button>
      ) : (
        <>
          <section className="mb-4 rounded-3xl comic-border comic-shadow bg-cream p-4">
            <p className="font-display text-sm font-bold">Manager roster sheet</p>
            <p className="text-xs font-semibold text-ink-muted">
              Name all 10 seats before draft night.
            </p>
            <ul className="mt-3 space-y-2">
              {league.teams.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-2">
                  <span className="w-36 truncate text-xs font-bold text-ink-muted">
                    {t.name}
                  </span>
                  <input
                    className="min-w-0 flex-1 rounded-xl comic-border bg-white px-2 py-1.5 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
                    value={names[t.id] ?? t.ownerName}
                    onChange={(e) =>
                      setNames((n) => ({ ...n, [t.id]: e.target.value }))
                    }
                  />
                  <Button
                    size="sm"
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const r = setTeamOwner(sport, t.id, names[t.id] ?? "");
                      if (r.ok) toast.message(`Saved ${names[t.id]}`);
                      else toast.error(r.error);
                    }}
                  >
                    Save
                  </Button>
                </li>
              ))}
            </ul>
          </section>

          {league.draft.status === "complete" && (
            <div className="mb-4 space-y-3">
              <p className="rounded-2xl comic-border bg-white px-3 py-2 text-sm font-bold">
                {lockCountdownBlurb(sport, league.currentWeek)}
                {league.lineupsLocked ? " · locked" : ""}
              </p>
              <WeekMatchupStrip
                sport={sport}
                league={league}
                week={league.currentWeek}
              />
              <Button asChild className="w-full sm:w-auto">
                <Link to="/sport/$sportId/roster" params={{ sportId: sport }}>
                  Set Week 1 lineup
                </Link>
              </Button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/sport/$sportId/draft" params={{ sportId: sport }}>
                Draft room
              </Link>
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const r = syncWeekFromCalendar(sport);
                if (r.ok) toast.success("Week synced from calendar");
                else toast.error(r.error);
              }}
            >
              Sync week
            </Button>
            {readStoredCommishHash() && (
              <input
                className="w-24 rounded-xl comic-border bg-white px-2 py-1.5 text-sm font-bold outline-none"
                type="password"
                inputMode="numeric"
                placeholder="PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                aria-label="Commissioner PIN"
              />
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!verifyCommishPin(pin, readStoredCommishHash())) {
                  toast.error("Commissioner PIN required");
                  return;
                }
                if (!window.confirm("Reset to 2026 undrafted preseason?")) {
                  return;
                }
                const r = startSeason(sport);
                if (r.ok) toast.success("Reset to 2026 preseason");
                else toast.error(r.error);
              }}
            >
              Reset season
            </Button>
            <Button asChild variant="outline">
              <Link to="/sport/$sportId/commissioner" params={{ sportId: sport }}>
                Commish
              </Link>
            </Button>
          </div>

          <p className="mt-4 text-xs font-semibold text-ink-muted">
            Live multi-phone room:{" "}
            {roomEnabled()
              ? "PartyKit host configured — open Draft to connect."
              : "Set VITE_PARTYKIT_HOST after npx partykit deploy (see SEASON-2026.md). Pass-the-phone works today."}
          </p>
        </>
      )}
    </AppShell>
  );
}
