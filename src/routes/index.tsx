import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { SportCard } from "@/components/fantasy/sport-card";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { MLB_TEST, SPORT_ORDER } from "@/lib/fantasy/sports";
import { CHURCH } from "@/lib/fantasy/brand";
import { NFL_2026, kickoffBlurb } from "@/lib/fantasy/season";

export const Route = createFileRoute("/")({
  component: HubPage,
});

function HubPage() {
  const leagues = useFantasyStore((s) => s.leagues);
  const profile = useFantasyStore((s) => s.profile);
  const joinHrDerby = useFantasyStore((s) => s.joinHrDerby);
  const joinLeague = useFantasyStore((s) => s.joinLeague);
  const startSeason = useFantasyStore((s) => s.startSeason);
  const hr = useFantasyStore((s) => s.hrDerby);
  const nfl = leagues.nfl;

  return (
    <AppShell
      title="Lighthouse Fantasy"
      subtitle={`${profile.displayName} · ${CHURCH.leagueName}`}
    >
      <div className="mb-6 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-coral/25 via-cream to-sky/40 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-coral">
              Featured · {NFL_2026.seasonYear} season
            </p>
            <h2 className="font-display text-2xl font-bold">🏈 Beacon NFL</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">
              Full PPR · draft night {NFL_2026.draftNightHint.split(" · ")[0]} ·
              Week 1 {NFL_2026.kickoffLabel}
            </p>
            <p className="mt-2 text-xs font-bold">
              Code <span className="font-mono text-coral">{nfl.code}</span> ·{" "}
              {kickoffBlurb("nfl")} · Phase {nfl.phase}
            </p>
          </div>
          <span className="text-4xl" aria-hidden>
            🏈
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {nfl.joined ? (
            <>
              <Button asChild>
                <Link to="/sport/$sportId/draft" params={{ sportId: "nfl" }}>
                  {nfl.draft.status === "complete" ? "Draft board" : "Open draft"}
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/sport/$sportId" params={{ sportId: "nfl" }}>
                  League home
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/sport/$sportId/commissioner" params={{ sportId: "nfl" }}>
                  Commish
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                onClick={() => {
                  const r = joinLeague("nfl", "BEACON-NFL");
                  if (r.ok) toast.success("You're in Beacon NFL — claim a team & draft!");
                  else toast.error(r.error);
                }}
              >
                Join with BEACON-NFL
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const r = startSeason("nfl");
                  if (r.ok) toast.success("2026 preseason ready");
                  else toast.error(r.error);
                }}
              >
                Start 2026 season
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mb-6 rounded-3xl comic-border comic-shadow bg-cream p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">
              Also running · buddy challenge
            </p>
            <h2 className="font-display text-lg font-bold">💥 Home Run League</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">
              Chad vs John — pick <strong>3 hitters</strong>. Code{" "}
              <span className="font-mono text-coral">{MLB_TEST.code}</span>
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {hr.joined ? (
            <Button asChild size="sm">
              <Link to="/sport/$sportId/picks" params={{ sportId: "mlb" }}>
                Pick 3
              </Link>
            </Button>
          ) : (
            <>
              <Button
                size="sm"
                type="button"
                onClick={() => {
                  joinHrDerby("john", "John");
                  toast.success("John is in!");
                }}
              >
                Join as John
              </Button>
              <Button
                size="sm"
                type="button"
                variant="secondary"
                onClick={() => {
                  joinHrDerby("chad", "Chad");
                  toast.success("Chad is in!");
                }}
              >
                Join as Chad
              </Button>
            </>
          )}
          <Button asChild size="sm" variant="outline">
            <Link to="/play/mlb">HR lobby</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/twin">3D twin</Link>
          </Button>
        </div>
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
