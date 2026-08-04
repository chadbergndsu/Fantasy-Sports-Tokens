import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";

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
  const [note, setNote] = useState(league.commissionerNote ?? "");
  const path = `/sport/${sport}/commissioner`;
  const meta = SPORTS[sport];

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Commissioner"
      subtitle={`${meta.emoji} Tools Yahoo buries — simple for a church league`}
    >
      <LeagueNav sport={sport} path={path} />

      {!league.joined ? (
        <p className="rounded-2xl comic-border bg-coral-soft px-3 py-2 text-sm font-bold">
          Join the league to run demo commissioner tools.
        </p>
      ) : (
        <div className="space-y-4">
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
