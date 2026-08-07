import { useMemo } from "react";
import type { DraftState, SportId, Team } from "@/lib/fantasy/types";
import { buildDraftBoard, draftBoardByRound } from "@/lib/fantasy/draft-board";
import { allPlayers } from "@/lib/fantasy/seed";
import { cn } from "@/lib/utils";

/** Snake draft board — rounds × seats, before and during draft night. */
export function DraftBoardPreview({
  sport,
  teams,
  draft,
  maxRounds = 4,
}: {
  sport: SportId;
  teams: Team[];
  draft: DraftState;
  maxRounds?: number;
}) {
  const playerById = useMemo(
    () => new Map(allPlayers(sport).map((p) => [p.id, p])),
    [sport],
  );
  const rounds = useMemo(
    () => draftBoardByRound(buildDraftBoard(teams, draft)).slice(0, maxRounds),
    [teams, draft, maxRounds],
  );

  if (rounds.length === 0) return null;

  return (
    <section className="mb-4 rounded-3xl comic-border comic-shadow bg-white p-4">
      <p className="text-[10px] font-bold uppercase text-ink-muted">Snake board</p>
      <p className="font-display text-lg font-bold">
        First {rounds.length} rounds · {teams.length} seats
      </p>
      <div className="mt-3 space-y-3 overflow-x-auto">
        {rounds.map((row, ri) => (
          <div key={row[0]?.round ?? ri}>
            <p className="mb-1 text-[10px] font-bold uppercase text-ink-muted">
              Round {row[0]?.round ?? ri + 1}
            </p>
            <div className="flex min-w-max gap-1.5">
              {row.map((cell) => {
                const pl = cell.playerId ? playerById.get(cell.playerId) : null;
                return (
                  <div
                    key={cell.overall}
                    className={cn(
                      "w-28 shrink-0 rounded-2xl px-2 py-1.5 text-[11px] font-bold",
                      cell.onClock
                        ? "bg-coral text-white"
                        : cell.done
                          ? "bg-sky/30"
                          : "bg-cream",
                    )}
                  >
                    <p className="truncate text-[9px] uppercase opacity-80">
                      {cell.overall}. {cell.ownerName}
                    </p>
                    <p className="truncate">
                      {pl ? pl.name : cell.done ? "—" : "Open"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
