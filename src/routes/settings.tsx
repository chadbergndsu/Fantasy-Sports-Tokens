import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { APP, CHURCH } from "@/lib/fantasy/brand";
import { SPORT_ORDER } from "@/lib/fantasy/sports";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const profile = useFantasyStore((s) => s.profile);
  const setDisplayName = useFantasyStore((s) => s.setDisplayName);
  const resetDemo = useFantasyStore((s) => s.resetDemo);
  const leaveLeague = useFantasyStore((s) => s.leaveLeague);
  const resetFamilyLeague = useFantasyStore((s) => s.resetFamilyLeague);
  const leagues = useFantasyStore((s) => s.leagues);
  const fam = useFantasyStore((s) => s.familyPicks);

  return (
    <AppShell title="Settings" subtitle="Guest demo controls">
      <div className="space-y-4">
        <section className="rounded-3xl comic-border comic-shadow bg-cream p-4">
          <label className="font-display text-sm font-bold" htmlFor="displayName">
            Manager name
          </label>
          <input
            id="displayName"
            className="mt-2 w-full rounded-2xl comic-border bg-white px-4 py-3 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
            value={profile.displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <p className="mt-2 text-xs font-semibold text-ink-muted">
            Shown on your team in each sport league you join.
          </p>
        </section>

        <section className="rounded-3xl comic-border comic-shadow bg-white p-4">
          <p className="font-display text-sm font-bold">Joined leagues</p>
          <ul className="mt-2 space-y-2">
            {SPORT_ORDER.map((sport) => {
              const L = leagues[sport];
              return (
                <li
                  key={sport}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-cream px-3 py-2 text-sm font-bold"
                >
                  <span>
                    {L.name}{" "}
                    <span className="text-ink-muted">
                      {L.joined ? "· joined" : "· not joined"}
                    </span>
                  </span>
                  {L.joined && (
                    <Button
                      size="sm"
                      variant="outline"
                      type="button"
                      onClick={() => {
                        leaveLeague(sport);
                        toast.message(`Left ${L.name}`);
                      }}
                    >
                      Leave
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-3xl comic-border comic-shadow bg-white p-4">
          <p className="font-display text-sm font-bold">Family Pick League</p>
          <p className="mt-1 text-xs font-semibold text-ink-muted">
            {fam.joined
              ? `${fam.members.length} playing · week ${fam.currentWeek}`
              : "Not started"}
          </p>
          {fam.joined && (
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              type="button"
              onClick={() => {
                resetFamilyLeague();
                toast.message("Family Pick League reset");
              }}
            >
              Reset family league
            </Button>
          )}
        </section>

        <section className="rounded-3xl comic-border comic-shadow bg-coral-soft p-4">
          <p className="font-display text-sm font-bold">Reset demo league</p>
          <p className="mt-1 text-xs font-semibold text-ink-muted">
            Clears local save ({APP.persistKey}, v{APP.version}) and reseeds all three sports plus
            Family Pick League — drafts, tokens, trades, coach state, and fellowship chat included.
          </p>
          <Button
            className="mt-3"
            type="button"
            variant="default"
            onClick={() => {
              resetDemo();
              toast.success("Demo reset — fresh seasons!");
            }}
          >
            Reset demo
          </Button>
        </section>

        <p className="text-center text-xs font-semibold text-ink-muted">
          {CHURCH.name}
          <br />
          {CHURCH.address}, {CHURCH.city}
        </p>
      </div>
    </AppShell>
  );
}
