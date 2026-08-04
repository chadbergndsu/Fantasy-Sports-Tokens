import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { MLB_TEST } from "@/lib/fantasy/sports";

export const Route = createFileRoute("/play/mlb")({
  component: PlayMlbPage,
});

/**
 * One-tap MLB entry for John (or any guest) — no Yahoo-style maze.
 */
function PlayMlbPage() {
  const navigate = useNavigate();
  const league = useFantasyStore((s) => s.leagues.mlb);
  const joinMlbAsGuest = useFantasyStore((s) => s.joinMlbAsGuest);
  const profile = useFantasyStore((s) => s.profile);
  const [name, setName] = useState(
    profile.displayName === "Guest Manager" ? MLB_TEST.defaultGuestName : profile.displayName,
  );

  useEffect(() => {
    if (league.joined) {
      // already in — land on live board
    }
  }, [league.joined]);

  const enter = (who: string) => {
    const res = joinMlbAsGuest(who);
    if (!res.ok) {
      toast.error(res.error ?? "Could not join MLB");
      return;
    }
    toast.success(`Welcome, ${who}! You're in LBC Beacon MLB.`);
    void navigate({ to: "/sport/$sportId/scoreboard", params: { sportId: "mlb" } });
  };

  return (
    <AppShell
      title="MLB is live"
      subtitle="Buddy test · Lighthouse Beacon League · no account needed"
    >
      <div className="rounded-3xl comic-border comic-shadow bg-gradient-to-br from-amber-100 via-cream to-sky/30 p-6">
        <p className="text-5xl" aria-hidden>
          ⚾
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold">LBC Beacon MLB</h2>
        <p className="mt-1 text-sm font-semibold text-ink-muted">{MLB_TEST.blurb}</p>
        <p className="mt-3 text-xs font-bold">
          Invite code: <span className="font-mono text-coral">{MLB_TEST.code}</span> · Week{" "}
          {league.currentWeek} · 10 teams
        </p>

        {league.joined ? (
          <div className="mt-5 space-y-2">
            <p className="text-sm font-bold text-ink">
              You&apos;re already in as <strong>{profile.displayName}</strong>.
            </p>
            <Button asChild className="w-full">
              <Link to="/sport/$sportId/scoreboard" params={{ sportId: "mlb" }}>
                Open live scores
              </Link>
            </Button>
            <Button asChild variant="secondary" className="w-full">
              <Link to="/sport/$sportId" params={{ sportId: "mlb" }}>
                League home
              </Link>
            </Button>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <Button
              type="button"
              className="w-full"
              size="lg"
              onClick={() => enter(MLB_TEST.defaultGuestName)}
            >
              I&apos;m John — join MLB now
            </Button>
            <div className="rounded-2xl comic-border bg-white p-3">
              <label className="text-xs font-bold text-ink-muted" htmlFor="guestName">
                Or join as someone else
              </label>
              <input
                id="guestName"
                className="mt-1 w-full rounded-xl comic-border px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
              <Button
                type="button"
                variant="secondary"
                className="mt-2 w-full"
                onClick={() => enter(name)}
              >
                Join MLB as {name.trim() || "Guest"}
              </Button>
            </div>
          </div>
        )}

        <ol className="mt-6 list-decimal space-y-1 pl-5 text-xs font-semibold text-ink-muted">
          <li>Join with the button above (code is automatic).</li>
          <li>
            Tap <strong>Live</strong> for win probability scoreboard.
          </li>
          <li>
            Try <strong>Coach</strong>, <strong>Roster</strong>, and <strong>Chat</strong>.
          </li>
          <li>Cartoon place icons update when standings change.</li>
        </ol>
      </div>
    </AppShell>
  );
}
