import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { CHURCH } from "@/lib/fantasy/brand";
import { BEACON_TOKEN_START, PLAYOFF_SPOTS } from "@/lib/fantasy/types";

export const Route = createFileRoute("/rules")({
  component: RulesPage,
});

function RulesPage() {
  return (
    <AppShell title="League charter" subtitle={`${CHURCH.leagueName} · fellowship first`}>
      <article className="space-y-4 rounded-3xl comic-border comic-shadow bg-cream p-5 text-sm font-semibold text-ink">
        <section>
          <h2 className="font-display text-lg font-bold">Spirit</h2>
          <p className="mt-1 text-ink-muted">
            This is a church fellowship league — not a money league. Encourage one another,
            keep trash talk kind, and show up for watch parties when you can.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Family Pick League</h2>
          <p className="mt-1 text-ink-muted">
            Simple weekly pool for the dinner table. Code <strong>BEACON-FAM</strong>. Each person
            picks one NFL team to win and one skill player. Team win = 10, tie = 5, plus the
            player&apos;s fantasy points. Same-phone play is the default — add names and pass it
            around. Not a money league.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Sports</h2>
          <p className="mt-1 text-ink-muted">
            Yahoo-style: separate leagues for NFL, college football, and MLB. Join each with its
            invite code. Place icons and standings are per sport. Home Run League (Chad vs John)
            stays on MLB.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Scoring & playoffs</h2>
          <p className="mt-1 text-ink-muted">
            Football: PPR-style points. Baseball: H2H points. Top{" "}
            <strong>{PLAYOFF_SPOTS}</strong> make the Lighthouse Cup (or sport equivalent).
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Beacon Tokens</h2>
          <p className="mt-1 text-ink-muted">
            Every team starts with <strong>{BEACON_TOKEN_START}</strong> season tokens. Highest bid
            wins free agents. Tokens are not cash and never leave the demo.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Draft</h2>
          <p className="mt-1 text-ink-muted">
            Snake draft with a live clock and CPU auto-pick. Restarting a draft clears rosters and
            resets tokens for the demo.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Home church</h2>
          <p className="mt-1 text-ink-muted">
            {CHURCH.name}
            <br />
            {CHURCH.address}, {CHURCH.city}
          </p>
        </section>
      </article>
    </AppShell>
  );
}
