import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";

export const Route = createFileRoute("/sport/$sportId/recap")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: RecapPage,
});

function RecapPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const path = `/sport/${sport}/recap`;
  const meta = SPORTS[sport];
  const current =
    league.weekRecaps.find((r) => r.week === league.currentWeek) ??
    league.weekRecaps[league.weekRecaps.length - 1];

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Bible story recap"
      subtitle={`${meta.emoji} Weekly fellowship lens on the scores`}
    >
      <LeagueNav sport={sport} path={path} />

      {current && (
        <div className="mb-5 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-amber-100 to-cream p-5">
          <p className="text-[10px] font-bold uppercase text-ink-muted">
            Week {current.week}
          </p>
          <h2 className="font-display text-2xl font-bold">{current.title}</h2>
          <p className="mt-2 text-sm font-semibold text-ink">{current.story}</p>
          <p className="mt-4 font-display text-sm font-bold">{current.verseRef}</p>
          <p className="text-sm italic font-semibold text-ink-muted">{current.verseText}</p>
        </div>
      )}

      <h3 className="mb-2 font-display text-lg font-bold">Earlier weeks</h3>
      <ul className="space-y-2">
        {[...league.weekRecaps].reverse().map((r) => (
          <li key={r.week} className="rounded-2xl comic-border bg-white px-3 py-2">
            <p className="text-sm font-bold">
              Week {r.week}: {r.title}
            </p>
            <p className="text-xs font-semibold text-ink-muted">{r.verseRef}</p>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
