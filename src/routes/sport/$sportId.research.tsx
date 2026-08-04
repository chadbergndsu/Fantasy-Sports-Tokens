import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { buildResearchBoard, searchPlayers } from "@/lib/fantasy/research";
import { formatPoints, cn } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/research")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: ResearchPage,
});

function ResearchPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const [q, setQ] = useState("");
  const [pos, setPos] = useState<string>("ALL");
  const path = `/sport/${sport}/research`;
  const meta = SPORTS[sport];

  const board = useMemo(() => buildResearchBoard(league), [league]);
  const positions = useMemo(() => {
    const set = new Set(board.map((c) => c.player.position));
    return ["ALL", ...[...set].sort()];
  }, [board]);
  const filtered = searchPlayers(board, q, pos).slice(0, 40);

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Player research"
      subtitle={`${meta.emoji} Ownership · trend · start score · buzz (clearer than Yahoo clutter)`}
    >
      <LeagueNav sport={sport} path={path} />

      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <input
          className="min-w-0 flex-1 rounded-2xl comic-border bg-white px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
          placeholder="Search name or team…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="rounded-2xl comic-border bg-cream px-3 py-2 text-sm font-bold"
          value={pos}
          onChange={(e) => setPos(e.target.value)}
        >
          {positions.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <ul className="space-y-2">
        {filtered.map((c) => (
          <li
            key={c.player.id}
            className="rounded-3xl comic-border bg-white p-3 comic-shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {c.player.name}{" "}
                  <span className="text-ink-muted">
                    {c.player.team} · {c.player.position}
                    {c.player.injury ? ` · ${c.player.injury}` : ""}
                  </span>
                </p>
                <p className="text-xs font-semibold text-ink-muted">{c.buzz}</p>
                <p className="mt-1 text-[11px] font-bold">
                  {c.ownedByName ? (
                    <span className="text-ink">Owned by {c.ownedByName}</span>
                  ) : (
                    <span className="text-coral">Free agent</span>
                  )}{" "}
                  · {c.percentOwned}% rostered in sim
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-lg font-bold">
                  {formatPoints(c.startScore)}
                </p>
                <p
                  className={cn(
                    "text-[10px] font-bold uppercase",
                    c.trend === "hot" && "text-coral",
                    c.trend === "cold" && "text-ink-muted",
                    c.trend === "steady" && "text-sky",
                  )}
                >
                  {c.trend}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
