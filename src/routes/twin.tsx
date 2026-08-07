import { useMemo, useState, lazy, Suspense } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { SPORTS } from "@/lib/fantasy/sports";
import {
  buildBeaconTwin,
  type TwinFocus,
} from "@/lib/fantasy/twin";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/twin")({
  ssr: false,
  component: TwinPage,
});

const BeaconTwinCanvas = lazy(() => import("@/components/twin/beacon-twin-canvas"));

const FOCUS_OPTIONS: { id: TwinFocus; label: string }[] = [
  { id: "hr", label: "HR League" },
  { id: "nfl", label: "NFL" },
  { id: "cfb", label: "CFB" },
  { id: "mlb", label: "MLB" },
];

function TwinFallback() {
  return (
    <div className="flex h-[min(70vh,560px)] w-full items-center justify-center rounded-3xl comic-border comic-shadow bg-sky/30">
      <p className="font-display text-lg font-bold text-ink-muted">
        Warming up the Beacon twin…
      </p>
    </div>
  );
}

function TwinPage() {
  const [focus, setFocus] = useState<TwinFocus>("hr");
  const hr = useFantasyStore((s) => s.hrDerby);
  const leagues = useFantasyStore((s) => s.leagues);

  const state = useMemo(
    () =>
      buildBeaconTwin({
        focus,
        hr,
        leagues: {
          nfl: leagues.nfl,
          cfb: leagues.cfb,
          mlb: leagues.mlb,
        },
        sportLabels: {
          nfl: SPORTS.nfl.name,
          cfb: SPORTS.cfb.name,
          mlb: SPORTS.mlb.name,
        },
      }),
    [focus, hr, leagues],
  );

  return (
    <AppShell title="3D Digital Twin" subtitle={state.subtitle}>
      <div className="mb-4 flex flex-wrap gap-2">
        {FOCUS_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setFocus(opt.id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-bold comic-border",
              focus === opt.id
                ? "bg-ink text-cream"
                : "bg-white text-ink hover:bg-cream",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <ClientOnly fallback={<TwinFallback />}>
        <Suspense fallback={<TwinFallback />}>
          <BeaconTwinCanvas
            state={state}
            className="h-[min(70vh,560px)] w-full overflow-hidden rounded-3xl comic-border comic-shadow bg-[#c8e8f8]"
          />
        </Suspense>
      </ClientOnly>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-4">
          <p className="font-display text-lg font-bold">Live mirror</p>
          <ul className="mt-2 space-y-1 text-sm font-semibold text-ink-muted">
            <li>
              Source: <span className="text-ink">{state.sourceLabel}</span>
            </li>
            <li>
              Week {state.week}/{state.totalWeeks}
              {state.locked ? " · locked" : ""}
            </li>
            <li>
              Beacon pulse {Math.round(state.pulse * 100)}% · lamp{" "}
              {Math.round(state.beaconIntensity * 100)}%
            </li>
          </ul>
          {state.sides.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm font-bold">
              {state.sides.map((s) => (
                <li key={s.id}>
                  {s.label}: {s.seasonHrs} season HR · week {s.weekHrs}
                  {s.ready ? " · picks locked in" : ` · ${s.pickCount}/${s.picksNeeded}`}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-3xl comic-border comic-shadow bg-cream p-4">
          <p className="font-display text-lg font-bold">How to use</p>
          <p className="mt-2 text-sm font-semibold text-ink-muted">
            Drag to orbit. Pinch/scroll to zoom. Towers grow with season HRs;
            floating bombs are this week&apos;s mash. Classic sports show
            standings pads around the lighthouse.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/play/mlb">HR lobby</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to="/sport/$sportId/picks" params={{ sportId: "mlb" }}>
                Pick 3
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/sport/$sportId/scoreboard" params={{ sportId: "mlb" }}>
                Board
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
