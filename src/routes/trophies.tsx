import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { useFantasyStore } from "@/lib/fantasy/store";
import { SPORTS } from "@/lib/fantasy/sports";

export const Route = createFileRoute("/trophies")({
  component: TrophiesPage,
});

function TrophiesPage() {
  const trophies = useFantasyStore((s) => s.trophies);

  return (
    <AppShell
      title="Trophy hall"
      subtitle="Lighthouse Cups & fellowship awards"
    >
      <div className="grid gap-3">
        {trophies.map((t) => {
          const meta = SPORTS[t.sport];
          return (
            <div
              key={t.id}
              className="rounded-3xl comic-border comic-shadow bg-gradient-to-br from-amber-100 to-cream p-4"
            >
              <p className="text-4xl" aria-hidden>
                {t.emoji}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold">{t.title}</h2>
              <p className="text-xs font-bold text-ink-muted">
                {meta.emoji} {t.seasonLabel}
              </p>
              <p className="mt-2 text-sm font-semibold">{t.blurb}</p>
              <Link
                to="/sport/$sportId"
                params={{ sportId: t.sport }}
                className="mt-2 inline-block text-xs font-bold text-coral underline"
              >
                Open {meta.shortName} league
              </Link>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
