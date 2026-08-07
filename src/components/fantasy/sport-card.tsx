import { Link } from "@tanstack/react-router";
import { SPORTS } from "@/lib/fantasy/sports";
import type { League, SportId } from "@/lib/fantasy/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const accents: Record<string, string> = {
  coral: "from-coral/30 to-cream",
  sky: "from-sky/40 to-cream",
  cream: "from-amber-100 to-cream",
};

export function SportCard({ sport, league }: { sport: SportId; league: League }) {
  const meta = SPORTS[sport];
  const featured = sport === "nfl";
  return (
    <div
      className={cn(
        "flex flex-col rounded-3xl comic-border comic-shadow bg-gradient-to-br p-5",
        accents[meta.accent] ?? "from-white to-cream",
        featured && "ring-4 ring-coral/40",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          {featured && (
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-coral">
              Featured · 2026 season · Week 1 Sep 10
            </p>
          )}
          <p className="text-4xl" aria-hidden>
            {meta.emoji}
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink">{meta.name}</h2>
          <p className="mt-1 text-sm font-semibold text-ink-muted">{meta.tagline}</p>
        </div>
        {league.joined ? (
          <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-cream">
            Joined
          </span>
        ) : (
          <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-ink-muted comic-border">
            Open
          </span>
        )}
      </div>
      <p className="mt-3 text-xs font-medium text-ink-muted">{meta.scoringLabel}</p>
      <p className="mt-1 text-xs font-bold text-ink">
        {sport === "mlb"
          ? `HR picks · Code ${league.code}`
          : `${league.seasonYear} · ${league.phase} · Week ${league.currentWeek} · Code ${league.code}`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link to="/sport/$sportId" params={{ sportId: sport }}>
            {league.joined ? "Open league" : "Sign up"}
          </Link>
        </Button>
        {league.joined && sport !== "mlb" && league.phase === "preseason" && (
          <Button asChild size="sm" variant="secondary">
            <Link to="/sport/$sportId/draft" params={{ sportId: sport }}>
              Draft
            </Link>
          </Button>
        )}
        {league.joined && (
          <Button asChild size="sm" variant="secondary">
            <Link to="/sport/$sportId/standings" params={{ sportId: sport }}>
              Standings
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
