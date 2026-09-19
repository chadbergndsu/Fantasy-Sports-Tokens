import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { FAMILY_TEST } from "@/lib/fantasy/sports";
import { FAMILY_MAX_MEMBERS } from "@/lib/fantasy/family-picks";

export const Route = createFileRoute("/play/family")({
  component: PlayFamilyPage,
});

function PlayFamilyPage() {
  const navigate = useNavigate();
  const fam = useFantasyStore((s) => s.familyPicks);
  const profile = useFantasyStore((s) => s.profile);
  const startFamilyLeague = useFantasyStore((s) => s.startFamilyLeague);
  const addFamilyMember = useFantasyStore((s) => s.addFamilyMember);
  const setFamilyActiveMember = useFantasyStore((s) => s.setFamilyActiveMember);
  const [name, setName] = useState("");

  const begin = () => {
    const res = startFamilyLeague(profile.displayName === "Guest Manager" ? "Chad" : profile.displayName);
    if (!res.ok) {
      toast.error(res.error ?? "Could not start");
      return;
    }
    toast.success("League started — add the family");
    void navigate({ to: "/family" });
  };

  const add = () => {
    const res = addFamilyMember(name);
    if (!res.ok) {
      toast.error(res.error ?? "Could not add");
      return;
    }
    toast.success(`${name.trim()} is in`);
    setName("");
  };

  return (
    <AppShell
      title="Family Pick League"
      subtitle="Weekly · one team + one player · pass the phone"
    >
      <div className="rounded-3xl comic-border comic-shadow bg-gradient-to-br from-coral/20 via-cream to-sky/30 p-6">
        <p className="text-5xl" aria-hidden>
          🏈
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold">LBC Beacon Family Picks</h2>
        <p className="mt-1 text-sm font-semibold text-ink-muted">{FAMILY_TEST.blurb}</p>
        <p className="mt-3 text-xs font-bold">
          Code <span className="font-mono text-coral">{FAMILY_TEST.code}</span> · NFL week{" "}
          {fam.currentWeek} of {fam.totalWeeks}
        </p>

        {!fam.joined ? (
          <div className="mt-5">
            <Button type="button" size="lg" className="w-full" onClick={begin}>
              Start our family league
            </Button>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <p className="text-sm font-bold">{fam.members.length} in the league</p>
            <ul className="flex flex-wrap gap-2">
              {fam.members.map((m) => (
                <li key={m.id}>
                  <Button
                    type="button"
                    size="sm"
                    variant={fam.activeMemberId === m.id ? "default" : "outline"}
                    onClick={() => {
                      setFamilyActiveMember(m.id);
                      void navigate({ to: "/family/picks" });
                    }}
                  >
                    I&apos;m {m.displayName}
                  </Button>
                </li>
              ))}
            </ul>
            {fam.members.length < FAMILY_MAX_MEMBERS && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  className="w-full rounded-2xl comic-border bg-white px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
                  placeholder="Add a name (kid, spouse, cousin…)"
                  value={name}
                  maxLength={24}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") add();
                  }}
                />
                <Button type="button" variant="secondary" onClick={add}>
                  Add
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/family/picks">Make this week&apos;s picks</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/family/board">Board</Link>
              </Button>
            </div>
          </div>
        )}

        <ol className="mt-6 list-decimal space-y-1 pl-5 text-xs font-semibold text-ink-muted">
          <li>Add everyone who wants to play (same phone is fine).</li>
          <li>Each person picks <strong>one NFL team</strong> to win and <strong>one player</strong>.</li>
          <li>When two or more are ready, hit <strong>Lock &amp; score week</strong>.</li>
          <li>Team win = 10 · tie = 5 · player adds their fantasy points.</li>
        </ol>
      </div>
    </AppShell>
  );
}
