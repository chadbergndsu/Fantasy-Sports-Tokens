import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import {
  footballCalendar,
  kickoffBlurb,
  weekForDate,
} from "@/lib/fantasy/season";
import { PPR_RULE_BLURB } from "@/lib/fantasy/scoring";
import {
  hashCommishPin,
  readStoredCommishHash,
  verifyCommishPin,
  writeStoredCommishHash,
} from "@/lib/fantasy/commish";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/commissioner")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: CommissionerPage,
});

function CommissionerPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const setCurrentWeek = useFantasyStore((s) => s.setCurrentWeek);
  const toggleLineupsLocked = useFantasyStore((s) => s.toggleLineupsLocked);
  const setCommissionerNote = useFantasyStore((s) => s.setCommissionerNote);
  const advanceWeek = useFantasyStore((s) => s.advanceWeek);
  const startSeason = useFantasyStore((s) => s.startSeason);
  const loadMidseasonDemo = useFantasyStore((s) => s.loadMidseasonDemo);
  const syncWeekFromCalendar = useFantasyStore((s) => s.syncWeekFromCalendar);
  const claimTeam = useFantasyStore((s) => s.claimTeam);
  const scoreNflWeekLive = useFantasyStore((s) => s.scoreNflWeekLive);
  const exportLeagueJson = useFantasyStore((s) => s.exportLeagueJson);
  const importLeagueJson = useFantasyStore((s) => s.importLeagueJson);
  const [note, setNote] = useState(league.commissionerNote ?? "");
  const [handoff, setHandoff] = useState("");
  const [pin, setPin] = useState("");
  const [pinHash, setPinHash] = useState<string | null>(() => readStoredCommishHash());
  const path = `/sport/${sport}/commissioner`;
  const meta = SPORTS[sport];
  const isFootball = sport === "nfl" || sport === "cfb";
  const cal = isFootball ? footballCalendar(sport) : null;

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Commissioner"
      subtitle={`${meta.emoji} ${league.seasonYear} tools — fellowship league ops`}
    >
      <LeagueNav sport={sport} path={path} />

      {!league.joined ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Join the league to run commissioner tools.
        </p>
      ) : (
        <div className="space-y-4">
          {isFootball && cal && (
            <section className="rounded-3xl comic-border comic-shadow bg-gradient-to-br from-coral/20 to-cream p-4">
              <p className="font-display text-sm font-bold">
                {league.seasonYear} season kickoff
              </p>
              <p className="mt-1 text-xs font-semibold text-ink-muted">
                {kickoffBlurb(sport)} · Draft night: {cal.draftNightHint}
              </p>
              <p className="mt-1 text-[11px] font-bold text-ink">
                Phase: {league.phase} · Calendar week {weekForDate(cal)} ·{" "}
                {PPR_RULE_BLURB}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  type="button"
                  onClick={() => {
                    if (!verifyCommishPin(pin, pinHash)) {
                      toast.error("Commissioner PIN required");
                      return;
                    }
                    const r = startSeason(sport);
                    if (r.ok) toast.success("2026 preseason ready — undrafted Week 1");
                    else toast.error(r.error);
                  }}
                >
                  Start / reset 2026 season
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    const r = syncWeekFromCalendar(sport);
                    if (r.ok) {
                      toast.success(
                        `Synced to calendar Week ${weekForDate(cal)}`,
                      );
                    } else toast.error(r.error);
                  }}
                >
                  Sync week from calendar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  type="button"
                  onClick={() => {
                    if (!verifyCommishPin(pin, pinHash)) {
                      toast.error("Commissioner PIN required");
                      return;
                    }
                    const r = loadMidseasonDemo(sport);
                    if (r.ok) toast.message("Mid-season demo loaded (not real season)");
                    else toast.error(r.error);
                  }}
                >
                  Load mid-season demo
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/sport/$sportId/draft" params={{ sportId: sport }}>
                    Open draft
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link to="/sport/$sportId/ready" params={{ sportId: sport }}>
                    Ready checklist
                  </Link>
                </Button>
                {sport === "nfl" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    type="button"
                    onClick={async () => {
                      const r = await scoreNflWeekLive({
                        week: league.currentWeek,
                      });
                      if (r.ok) toast.success(`Scored from Sleeper (${r.source})`);
                      else toast.error(r.error ?? "Failed");
                    }}
                  >
                    Score week from Sleeper
                  </Button>
                )}
              </div>
            </section>
          )}

          {isFootball && (
            <section className="rounded-3xl comic-border comic-shadow bg-white p-4">
              <p className="font-display text-sm font-bold">Commissioner PIN</p>
              <p className="text-xs font-semibold text-ink-muted">
                Optional soft gate for reset/demo. Unset = open (guest demo). Device-local only.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  className="w-28 rounded-xl comic-border bg-cream px-2 py-1.5 text-sm font-bold outline-none"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="PIN"
                />
                <Button
                  size="sm"
                  type="button"
                  onClick={() => {
                    if (pin.trim().length < 4) {
                      toast.error("Use 4+ digits");
                      return;
                    }
                    const h = hashCommishPin(pin);
                    writeStoredCommishHash(h);
                    setPinHash(h);
                    toast.success("PIN saved on this device");
                  }}
                >
                  Set PIN
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  type="button"
                  onClick={() => {
                    writeStoredCommishHash(null);
                    setPinHash(null);
                    setPin("");
                    toast.message("PIN cleared — ops unlocked");
                  }}
                >
                  Clear PIN
                </Button>
                <span
                  className={cn(
                    "self-center text-xs font-bold",
                    pinHash ? "text-coral" : "text-ink-muted",
                  )}
                >
                  {pinHash ? "PIN active" : "No PIN"}
                </span>
              </div>
            </section>
          )}

          {isFootball && (
            <section className="rounded-3xl comic-border comic-shadow bg-cream p-4">
              <p className="font-display text-sm font-bold">Phone handoff</p>
              <p className="text-xs font-semibold text-ink-muted">
                Export league JSON, paste on another phone — bridge until PartyKit sync.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  type="button"
                  onClick={async () => {
                    const r = exportLeagueJson(sport);
                    if (!r.ok || !r.json) {
                      toast.error(r.error);
                      return;
                    }
                    setHandoff(r.json);
                    try {
                      await navigator.clipboard.writeText(r.json);
                      toast.success("League JSON copied");
                    } catch {
                      toast.message("Export ready below — copy manually");
                    }
                  }}
                >
                  Export / copy
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  type="button"
                  onClick={() => {
                    const r = importLeagueJson(handoff);
                    if (r.ok) toast.success(`Imported ${r.sport}`);
                    else toast.error(r.error);
                  }}
                >
                  Import paste
                </Button>
              </div>
              <textarea
                className="mt-2 min-h-20 w-full rounded-2xl comic-border bg-white px-3 py-2 font-mono text-[10px] outline-none focus:ring-2 focus:ring-sky"
                value={handoff}
                onChange={(e) => setHandoff(e.target.value)}
                placeholder="Paste league export JSON here…"
              />
            </section>
          )}

          {isFootball && (
            <section className="rounded-3xl comic-border comic-shadow bg-white p-4">
              <p className="font-display text-sm font-bold">Claim manager seat</p>
              <p className="text-xs font-semibold text-ink-muted">
                Draft night prep — tap a team to manage it on this device.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {league.teams.map((t) => (
                  <Button
                    key={t.id}
                    size="sm"
                    type="button"
                    variant={t.isUser ? "default" : "outline"}
                    onClick={() => {
                      const r = claimTeam(sport, t.id);
                      if (r.ok) toast.success(`You're managing ${t.name}`);
                      else toast.error(r.error);
                    }}
                  >
                    {t.name}
                  </Button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-3xl comic-border comic-shadow bg-cream p-4">
            <p className="font-display text-sm font-bold">Week controls</p>
            <p className="text-xs font-semibold text-ink-muted">
              Current week {league.currentWeek} of {league.totalWeeks}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                type="button"
                disabled={league.currentWeek <= 1}
                onClick={() => setCurrentWeek(sport, league.currentWeek - 1)}
              >
                − Week
              </Button>
              <Button
                size="sm"
                variant="secondary"
                type="button"
                disabled={league.currentWeek >= league.totalWeeks}
                onClick={() => setCurrentWeek(sport, league.currentWeek + 1)}
              >
                + Week
              </Button>
              <Button
                size="sm"
                type="button"
                onClick={() => {
                  advanceWeek(sport);
                  toast.success("Advanced a week");
                }}
              >
                Advance week
              </Button>
            </div>
          </section>

          <section className="rounded-3xl comic-border comic-shadow bg-white p-4">
            <p className="font-display text-sm font-bold">Lineup lock</p>
            <p className="text-xs font-semibold text-ink-muted">
              Status:{" "}
              <strong>{league.lineupsLocked ? "LOCKED" : "Open"}</strong>
              {cal ? ` · ${cal.lockHint}` : ""}
            </p>
            <Button
              className="mt-2"
              type="button"
              variant={league.lineupsLocked ? "secondary" : "default"}
              onClick={() => {
                toggleLineupsLocked(sport);
                toast.message(
                  league.lineupsLocked ? "Lineups unlocked" : "Lineups locked",
                );
              }}
            >
              {league.lineupsLocked ? "Unlock lineups" : "Lock lineups"}
            </Button>
          </section>

          <section className="rounded-3xl comic-border comic-shadow bg-sky/20 p-4">
            <p className="font-display text-sm font-bold">Announcement</p>
            <textarea
              className="mt-2 min-h-24 w-full rounded-2xl comic-border bg-white px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Message the whole league…"
            />
            <Button
              className="mt-2"
              type="button"
              onClick={() => {
                setCommissionerNote(sport, note);
                toast.success("Posted to chat + notifications");
              }}
            >
              Post announcement
            </Button>
          </section>
        </div>
      )}
    </AppShell>
  );
}
