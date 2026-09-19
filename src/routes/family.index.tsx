import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { FamilyNav } from "@/components/fantasy/family-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { FAMILY_TEST } from "@/lib/fantasy/sports";
import {
  FAMILY_MAX_MEMBERS,
  seasonStandings,
  weekPick,
} from "@/lib/fantasy/family-picks";

export const Route = createFileRoute("/family/")({
  component: FamilyHomePage,
});

function FamilyHomePage() {
  const fam = useFantasyStore((s) => s.familyPicks);
  const profile = useFantasyStore((s) => s.profile);
  const startFamilyLeague = useFantasyStore((s) => s.startFamilyLeague);
  const addFamilyMember = useFantasyStore((s) => s.addFamilyMember);
  const removeFamilyMember = useFantasyStore((s) => s.removeFamilyMember);
  const setFamilyActiveMember = useFantasyStore((s) => s.setFamilyActiveMember);
  const [name, setName] = useState("");
  const standings = seasonStandings(fam);
  const week = fam.currentWeek;
  const lockedWeeks = Object.values(fam.resultsByWeek).some((r) => r.locked);

  if (!fam.joined) {
    return (
      <AppShell title="Family Pick League" subtitle="Start a weekly team + player pool">
        <FamilyNav />
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-5 text-center">
          <p className="font-display text-lg font-bold">No family league yet</p>
          <p className="mt-1 text-sm font-semibold text-ink-muted">{FAMILY_TEST.blurb}</p>
          <Button
            className="mt-4"
            type="button"
            onClick={() => {
              const first =
                profile.displayName === "Guest Manager" ? "Chad" : profile.displayName;
              startFamilyLeague(first);
              toast.success("You're in — add the rest of the family");
            }}
          >
            Start as {profile.displayName === "Guest Manager" ? "Chad" : profile.displayName}
          </Button>
          <Button asChild variant="outline" className="mt-2">
            <Link to="/play/family">Open lobby</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Family Pick League"
      subtitle={`${FAMILY_TEST.code} · NFL week ${week} · one team + one player`}
    >
      <FamilyNav />

      <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-coral/15 to-cream p-4">
        <p className="text-[10px] font-bold uppercase text-ink-muted">This week</p>
        <p className="font-display text-xl font-bold">
          {fam.members.filter((m) => {
            const p = weekPick(m, week);
            return Boolean(p.teamId && p.playerId);
          }).length}
          /{fam.members.length} picks in
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/family/picks">Pick team + player</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/family/board">See the board</Link>
          </Button>
        </div>
      </div>

      <section className="mb-4 rounded-3xl comic-border comic-shadow bg-white p-4">
        <p className="font-display text-lg font-bold">Season table</p>
        {standings.every((r) => r.totalPoints === 0) ? (
          <p className="mt-2 text-sm font-semibold text-ink-muted">
            Lock week {week} to start the tally.
          </p>
        ) : (
          <ol className="mt-3 space-y-2">
            {standings.map((row, i) => (
              <li
                key={row.memberId}
                className="flex items-center justify-between rounded-2xl bg-cream px-3 py-2 text-sm font-bold"
              >
                <span>
                  {i + 1}. {row.displayName}
                </span>
                <span className="text-xs font-semibold text-ink-muted">
                  {row.totalPoints} pts · {row.weekWins} week wins · {row.teamWins}{" "}
                  team hits
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="rounded-3xl comic-border comic-shadow bg-cream p-4">
        <p className="font-display text-lg font-bold">Family</p>
        <ul className="mt-3 space-y-2">
          {fam.members.map((m) => {
            const pick = weekPick(m, week);
            return (
              <li
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2"
              >
                <button
                  type="button"
                  className="text-left text-sm font-bold"
                  onClick={() => setFamilyActiveMember(m.id)}
                >
                  {m.displayName}
                  <span className="mt-0.5 block text-xs font-semibold text-ink-muted">
                    {pick.teamId && pick.playerId
                      ? "Ready this week"
                      : pick.teamId || pick.playerId
                        ? "Halfway — still needs a pick"
                        : "No picks yet"}
                  </span>
                </button>
                {!lockedWeeks && fam.members.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const r = removeFamilyMember(m.id);
                      if (!r.ok) toast.error(r.error);
                    }}
                  >
                    Remove
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        {fam.members.length < FAMILY_MAX_MEMBERS && (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              className="w-full rounded-2xl comic-border bg-white px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
              placeholder="Add someone"
              value={name}
              maxLength={24}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const r = addFamilyMember(name);
                  if (!r.ok) toast.error(r.error);
                  else {
                    toast.success(`${name.trim()} joined`);
                    setName("");
                  }
                }
              }}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const r = addFamilyMember(name);
                if (!r.ok) toast.error(r.error);
                else {
                  toast.success(`${name.trim()} joined`);
                  setName("");
                }
              }}
            >
              Add
            </Button>
          </div>
        )}
      </section>
    </AppShell>
  );
}
