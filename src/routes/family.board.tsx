import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { FamilyNav } from "@/components/fantasy/family-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import {
  familyPlayerPool,
  seasonStandings,
  weekPick,
  weekStatus,
} from "@/lib/fantasy/family-picks";
import { NFL_TEAM_BY_ID, teamLabel, weekSlate } from "@/lib/fantasy/nfl-slate";
import { cn, formatPoints } from "@/lib/utils";

export const Route = createFileRoute("/family/board")({
  component: FamilyBoardPage,
});

function FamilyBoardPage() {
  const fam = useFantasyStore((s) => s.familyPicks);
  const lockFamilyWeek = useFantasyStore((s) => s.lockFamilyWeek);
  const advanceFamilyWeek = useFantasyStore((s) => s.advanceFamilyWeek);
  const setFamilyWeek = useFantasyStore((s) => s.setFamilyWeek);
  const week = fam.currentWeek;
  const status = weekStatus(fam, week);
  const result = status.result;
  const pool = familyPlayerPool();
  const standings = seasonStandings(fam);
  const slate = weekSlate(week);

  if (!fam.joined) {
    return (
      <AppShell title="Family board" subtitle="Start a league first">
        <FamilyNav />
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-5 text-center">
          <Button asChild>
            <Link to="/play/family">Open lobby</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Family board" subtitle={`Week ${week} · team wins + player points`}>
      <FamilyNav />

      <div className="mb-4 flex flex-wrap gap-2">
        {week > 1 && (
          <Button type="button" size="sm" variant="outline" onClick={() => setFamilyWeek(week - 1)}>
            Prev week
          </Button>
        )}
        {week < fam.totalWeeks && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              if (status.canLock) {
                toast.message("Lock this week before jumping ahead");
                return;
              }
              const r = advanceFamilyWeek();
              if (!r.ok) toast.error(r.error);
            }}
          >
            Next week
          </Button>
        )}
        {status.canLock && (
          <Button
            type="button"
            size="sm"
            onClick={() => {
              const r = lockFamilyWeek();
              if (!r.ok) toast.error(r.error);
              else toast.success("Scored from the demo slate");
            }}
          >
            Lock &amp; score
          </Button>
        )}
      </div>

      <section className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-amber-100 to-cream p-4">
        <p className="font-display text-lg font-bold">
          {status.locked ? "Week locked" : `${status.readyCount} ready to lock`}
        </p>
        {status.locked && result && result.winnerIds.length > 0 && (
          <p className="mt-1 text-sm font-semibold text-ink-muted">
            Week winner
            {result.winnerIds.length > 1 ? "s" : ""}:{" "}
            {result.winnerIds
              .map((id) => fam.members.find((m) => m.id === id)?.displayName ?? "—")
              .join(" · ")}
          </p>
        )}
        <ul className="mt-3 space-y-2">
          {fam.members.map((m) => {
            const score = result?.scores[m.id];
            const pick = weekPick(m, week);
            const player = pool.find((p) => p.id === (score?.playerId ?? pick.playerId));
            const showPicks = status.locked || m.id === fam.activeMemberId;
            return (
              <li key={m.id} className="rounded-2xl bg-white px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">
                    {m.displayName}
                    {result?.winnerIds.includes(m.id) ? " 👑" : ""}
                  </p>
                  <p className="text-sm font-bold">
                    {status.locked && score ? `${formatPoints(score.total)} pts` : "—"}
                  </p>
                </div>
                <p className="text-xs font-semibold text-ink-muted">
                  {showPicks
                    ? `${pick.teamId ? teamLabel(pick.teamId) : "No team"} · ${
                        player ? player.name : "No player"
                      }`
                    : pick.teamId && pick.playerId
                      ? "Picks in (hidden until lock)"
                      : "Still picking"}
                </p>
                {status.locked && score && (
                  <p className="mt-1 text-[11px] font-bold">
                    Team {score.teamPts} ({score.teamOutcome}) + player{" "}
                    {formatPoints(score.playerPts)}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {standings.some((r) => r.totalPoints > 0) && (
        <section className="mb-4 rounded-3xl comic-border comic-shadow bg-white p-4">
          <p className="font-display text-lg font-bold">Season</p>
          <ol className="mt-2 space-y-1">
            {standings.map((row, i) => (
              <li key={row.memberId} className="flex justify-between text-sm font-bold">
                <span>
                  {i + 1}. {row.displayName}
                </span>
                <span className="text-ink-muted">
                  {formatPoints(row.totalPoints)} · {row.weekWins} W
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="rounded-3xl comic-border comic-shadow bg-cream p-4">
        <p className="font-display text-lg font-bold">Week {week} slate</p>
        <ul className="mt-2 space-y-1 text-xs font-semibold">
          {slate.map((game) => {
            const box = result?.games[game.id];
            const away = NFL_TEAM_BY_ID[game.away];
            const home = NFL_TEAM_BY_ID[game.home];
            return (
              <li
                key={game.id}
                className={cn(
                  "flex justify-between rounded-xl bg-white px-3 py-1.5",
                  box && "font-bold",
                )}
              >
                <span>
                  {away?.name ?? game.away} @ {home?.name ?? game.home}
                </span>
                <span className="text-ink-muted">
                  {box ? `${box.awayPts}–${box.homePts}` : "—"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </AppShell>
  );
}
