import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/activity")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: ActivityPage,
});

const kindEmoji: Record<string, string> = {
  score: "📊",
  trade: "🔄",
  waiver: "🎫",
  chat: "💬",
  draft: "📋",
  award: "🏅",
  commissioner: "🗼",
  system: "✨",
};

function ActivityPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const path = `/sport/${sport}/activity`;
  const meta = SPORTS[sport];

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="League pulse"
      subtitle={`${meta.emoji} One feed — scores, trades, chat, commissioner`}
    >
      <LeagueNav sport={sport} path={path} />
      <ul className="space-y-2">
        {league.activity.map((a) => (
          <li
            key={a.id}
            className={cn(
              "rounded-3xl comic-border bg-white p-3",
              a.kind === "commissioner" && "bg-amber-50",
              a.kind === "score" && "bg-sky/10",
            )}
          >
            <p className="text-sm font-bold">
              <span className="mr-1">{kindEmoji[a.kind] ?? "•"}</span>
              {a.title}
            </p>
            <p className="text-xs font-semibold text-ink-muted">{a.body}</p>
            {a.href?.startsWith("/") && !a.href.startsWith("//") && (
              <a
                href={a.href}
                className="mt-1 inline-block text-[11px] font-bold text-coral underline"
              >
                Open
              </a>
            )}
          </li>
        ))}
        {league.activity.length === 0 && (
          <li className="text-sm font-bold text-ink-muted">No activity yet.</li>
        )}
      </ul>
    </AppShell>
  );
}
