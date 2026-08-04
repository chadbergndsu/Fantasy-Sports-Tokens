import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { SportCard } from "@/components/fantasy/sport-card";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { MLB_TEST, SPORT_ORDER } from "@/lib/fantasy/sports";
import { CHURCH } from "@/lib/fantasy/brand";
import { RANK_META } from "@/lib/fantasy/rank-icons";

export const Route = createFileRoute("/")({
  component: HubPage,
});

function HubPage() {
  const leagues = useFantasyStore((s) => s.leagues);
  const profile = useFantasyStore((s) => s.profile);
  const joinMlbAsGuest = useFantasyStore((s) => s.joinMlbAsGuest);
  const mlb = leagues.mlb;

  return (
    <AppShell
      title="Lighthouse Fantasy"
      subtitle={`${profile.displayName} · ${CHURCH.leagueName} · buddy-ready demo`}
    >
      {/* Featured: MLB for John */}
      <div className="mb-6 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-amber-100 via-cream to-sky/40 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-coral">
              Featured for testing
            </p>
            <h2 className="font-display text-2xl font-bold">⚾ MLB Beacon League</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">
              Built so your buddy John can jump in fast — no Yahoo maze, no money league.
            </p>
            <p className="mt-2 text-xs font-bold">
              Code <span className="font-mono text-coral">{MLB_TEST.code}</span> · Week{" "}
              {mlb.currentWeek} · {mlb.joined ? "You&apos;re in" : "Open"}
            </p>
          </div>
          <span className="text-4xl" aria-hidden>
            ⚾
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {mlb.joined ? (
            <>
              <Button asChild>
                <Link to="/sport/$sportId/scoreboard" params={{ sportId: "mlb" }}>
                  Open MLB live scores
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/play/mlb">MLB test lobby</Link>
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                onClick={() => {
                  const r = joinMlbAsGuest("John");
                  if (!r.ok) toast.error(r.error ?? "Join failed");
                  else toast.success("John is in MLB — go Live!");
                }}
              >
                Join as John (1 tap)
              </Button>
              <Button asChild variant="secondary">
                <Link to="/play/mlb">John&apos;s test link</Link>
              </Button>
            </>
          )}
        </div>
        <p className="mt-3 text-[11px] font-semibold text-ink-muted">
          Share with John: same Wi‑Fi →{" "}
          <code className="rounded bg-white px-1 comic-border text-[10px]">
            http://&lt;your-ip&gt;:8080/play/mlb
          </code>
        </p>
      </div>

      <div className="mb-6 rounded-3xl comic-border comic-shadow bg-cream p-4">
        <p className="font-display text-lg font-bold">How it works</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm font-semibold text-ink-muted">
          <li>
            Start with <strong>MLB</strong> (featured) — or NFL / CFB below.
          </li>
          <li>One-tap join or use invite code on the sport page.</li>
          <li>
            Place icons: {RANK_META.crown.emoji} crown → {RANK_META.lantern.emoji} lantern.
          </li>
          <li>Live scores, coach, tokens, chat — fellowship first.</li>
        </ol>
      </div>

      <h2 className="mb-3 font-display text-lg font-bold">All sports</h2>
      <div className="grid gap-4 sm:grid-cols-1">
        {SPORT_ORDER.map((sport) => (
          <SportCard key={sport} sport={sport} league={leagues[sport]} />
        ))}
      </div>
    </AppShell>
  );
}
