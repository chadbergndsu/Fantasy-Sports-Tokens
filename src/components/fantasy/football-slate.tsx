import { useCallback, useEffect, useState } from "react";
import {
  fetchFootballSlate,
  type FootballSlate,
  type FootballSlateKind,
} from "@/lib/fantasy/espn-football";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Real NFL/CFB games from ESPN public scoreboard — soft-fails offline. */
export function FootballSlateCard({ kind }: { kind: FootballSlateKind }) {
  const [slate, setSlate] = useState<FootballSlate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSlate(await fetchFootballSlate(kind));
    } catch {
      setError(
        kind === "nfl"
          ? "Could not reach ESPN NFL slate — Sleeper scoring still works."
          : "Could not reach ESPN CFB slate — fantasy demo still works offline.",
      );
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mb-4 rounded-3xl comic-border comic-shadow bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase text-ink-muted">
            Real {kind.toUpperCase()} slate · ESPN public API
          </p>
          <p className="font-display text-lg font-bold">
            {slate ? `${slate.games.length} games` : "Today’s football"}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={loading}
          onClick={() => void load()}
        >
          {loading ? "…" : "Refresh"}
        </Button>
      </div>

      {error && (
        <p className="mb-2 rounded-2xl bg-coral-soft px-3 py-2 text-xs font-bold">
          {error}
        </p>
      )}

      {!error && !slate && loading && (
        <p className="text-sm font-semibold text-ink-muted">Loading schedule…</p>
      )}

      {slate && slate.games.length === 0 && (
        <p className="text-sm font-semibold text-ink-muted">
          No games listed right now.
        </p>
      )}

      {slate && slate.games.length > 0 && (
        <ul className="max-h-64 space-y-2 overflow-y-auto">
          {slate.games.map((g) => (
            <li
              key={g.id}
              className={cn(
                "flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-sm font-bold",
                g.status === "in" ? "bg-coral-soft" : "bg-cream",
              )}
            >
              <span className="min-w-0 truncate">
                {g.away} @ {g.home}
              </span>
              <span className="shrink-0 tabular-nums text-ink-muted">
                {g.awayScore != null && g.homeScore != null
                  ? `${g.awayScore}–${g.homeScore}`
                  : g.detail}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
