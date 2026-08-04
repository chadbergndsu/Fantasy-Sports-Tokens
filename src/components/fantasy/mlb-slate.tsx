import { useCallback, useEffect, useState } from "react";
import { fetchMlbLiveSlate, type MlbLiveSlate } from "@/lib/fantasy/mlb-live";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Real MLB games from free statsapi — optional network, fails soft. */
export function MlbSlateCard() {
  const [slate, setSlate] = useState<MlbLiveSlate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMlbLiveSlate();
      setSlate(data);
    } catch {
      setError("Could not reach MLB Stats API — fantasy demo still works offline.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-3xl comic-border comic-shadow bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase text-ink-muted">
            Real MLB slate · free Stats API
          </p>
          <p className="font-display text-lg font-bold">
            {slate ? `Games · ${slate.date}` : "Today’s baseball"}
          </p>
        </div>
        <Button type="button" size="sm" variant="outline" disabled={loading} onClick={() => void load()}>
          {loading ? "…" : "Refresh"}
        </Button>
      </div>

      {error && (
        <p className="mb-2 rounded-2xl bg-coral-soft px-3 py-2 text-xs font-bold">{error}</p>
      )}

      {!error && !slate && loading && (
        <p className="text-sm font-semibold text-ink-muted">Loading schedule…</p>
      )}

      {slate && slate.games.length === 0 && (
        <p className="text-sm font-semibold text-ink-muted">No MLB games listed for this date.</p>
      )}

      {slate && slate.games.length > 0 && (
        <ul className="max-h-72 space-y-2 overflow-y-auto">
          {slate.games.map((g) => (
            <li
              key={g.gamePk}
              className={cn(
                "rounded-2xl comic-border px-3 py-2 text-sm",
                g.abstractState === "Live" && "bg-sky/15 border-sky",
                g.abstractState === "Final" && "bg-cream",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold">
                    {g.awayName}{" "}
                    <span className="text-ink-muted">
                      {g.awayScore ?? "–"}
                    </span>
                  </p>
                  <p className="truncate font-bold">
                    {g.homeName}{" "}
                    <span className="text-ink-muted">
                      {g.homeScore ?? "–"}
                    </span>
                  </p>
                </div>
                <div className="shrink-0 text-right text-[10px] font-bold uppercase text-ink-muted">
                  <p>{g.status}</p>
                  {g.inning && <p>{g.inning}</p>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-2 text-[10px] font-semibold text-ink-muted">
        Source: statsapi.mlb.com (no key) · same public endpoint open-source baseball tools use ·
        not affiliated with MLB
      </p>
    </div>
  );
}
