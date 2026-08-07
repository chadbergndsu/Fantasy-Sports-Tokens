import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { CHURCH } from "@/lib/fantasy/brand";
import { BEACON_TOKEN_START, PLAYOFF_SPOTS } from "@/lib/fantasy/types";
import { NFL_2026, CFB_2026 } from "@/lib/fantasy/season";
import { PPR_RULE_BLURB } from "@/lib/fantasy/scoring";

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
          <h2 className="font-display text-lg font-bold">2026 football season</h2>
          <p className="mt-1 text-ink-muted">
            NFL: draft night {NFL_2026.draftNightHint}. Week 1 kickoff{" "}
            <strong>{NFL_2026.kickoffLabel}</strong> ({NFL_2026.totalWeeks} weeks). Code{" "}
            <code className="rounded bg-white px-1 comic-border">BEACON-NFL</code>.
          </p>
          <p className="mt-2 text-ink-muted">
            CFB: Week 1 <strong>{CFB_2026.kickoffLabel}</strong> ({CFB_2026.totalWeeks} weeks).
            Code <code className="rounded bg-white px-1 comic-border">BEACON-CFB</code>.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Scoring & playoffs</h2>
          <p className="mt-1 text-ink-muted">{PPR_RULE_BLURB}</p>
          <p className="mt-2 text-ink-muted">
            Baseball: Home Run League (pick 3 · most HRs). Top{" "}
            <strong>{PLAYOFF_SPOTS}</strong> make the Lighthouse Cup.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Beacon Tokens</h2>
          <p className="mt-1 text-ink-muted">
            Every team starts with <strong>{BEACON_TOKEN_START}</strong> season tokens. Highest bid
            wins free agents. Tokens are not cash.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-bold">Draft</h2>
          <p className="mt-1 text-ink-muted">
            Snake draft with a live clock. Claim your manager seat in Commissioner tools, then
            start the draft from Draft. Restarting clears rosters and resets tokens.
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
