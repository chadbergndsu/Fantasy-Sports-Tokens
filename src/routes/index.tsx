import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { SportCard } from "@/components/fantasy/sport-card";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { FAMILY_TEST, MLB_TEST, SPORT_ORDER } from "@/lib/fantasy/sports";
import { CHURCH } from "@/lib/fantasy/brand";
import { seasonStandings } from "@/lib/fantasy/family-picks";

export const Route = createFileRoute("/")({
  component: HubPage,
});

function HubPage() {
  const leagues = useFantasyStore((s) => s.leagues);
  const profile = useFantasyStore((s) => s.profile);
  const joinHrDerby = useFantasyStore((s) => s.joinHrDerby);
  const startFamilyLeague = useFantasyStore((s) => s.startFamilyLeague);
  const hr = useFantasyStore((s) => s.hrDerby);
  const fam = useFantasyStore((s) => s.familyPicks);
  const familyLead = seasonStandings(fam)[0];

  return (
    <AppShell
      title="Lighthouse Fantasy"
      subtitle={`${profile.displayName} · ${CHURCH.leagueName}`}
    >
      <div className="mb-6 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-coral/20 via-cream to-sky/40 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-coral">
              Featured · family table
            </p>
            <h2 className="font-display text-2xl font-bold">🏈 Family Pick League</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">
              Each week pick <strong>one NFL team</strong> and <strong>one player</strong>. Highest
              score wins — pass the phone around.
            </p>
            <p className="mt-2 text-xs font-bold">
              Code <span className="font-mono text-coral">{FAMILY_TEST.code}</span> · Week{" "}
              {fam.currentWeek}
              {fam.joined
                ? ` · ${fam.members.length} playing${
                    familyLead && familyLead.totalPoints > 0
                      ? ` · ${familyLead.displayName} leads`
                      : ""
                  }`
                : " · Open"}
            </p>
          </div>
          <span className="text-4xl" aria-hidden>
            🏈
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {fam.joined ? (
            <>
              <Button asChild>
                <Link to="/family/picks">This week&apos;s picks</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/family/board">Board</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/family">Family table</Link>
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                onClick={() => {
                  const first =
                    profile.displayName === "Guest Manager" ? "Chad" : profile.displayName;
                  startFamilyLeague(first);
                  toast.success("Family league is on — add names on the table");
                }}
              >
                Start family league
              </Button>
              <Button asChild variant="outline">
                <Link to="/play/family">Lobby</Link>
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mb-6 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-amber-100 via-cream to-sky/40 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-coral">
              Buddy challenge
            </p>
            <h2 className="font-display text-2xl font-bold">💥 Home Run League</h2>
            <p className="mt-1 text-sm font-semibold text-ink-muted">
              Chad vs John — each week pick <strong>3 hitters</strong>. Most home runs wins.
            </p>
            <p className="mt-2 text-xs font-bold">
              Code <span className="font-mono text-coral">{MLB_TEST.code}</span> · Week{" "}
              {hr.currentWeek} · {hr.joined ? "You're in" : "Open"}
            </p>
          </div>
          <span className="text-4xl" aria-hidden>
            💥
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {hr.joined ? (
            <>
              <Button asChild>
                <Link to="/sport/$sportId/picks" params={{ sportId: "mlb" }}>
                  Pick 3 hitters
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/sport/$sportId/scoreboard" params={{ sportId: "mlb" }}>
                  HR board
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/twin">3D twin</Link>
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                onClick={() => {
                  joinHrDerby("john", "John");
                  toast.success("John is in — pick 3 mashers!");
                }}
              >
                Join as John
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  joinHrDerby("chad", "Chad");
                  toast.success("Chad is in — pick 3 mashers!");
                }}
              >
                Join as Chad
              </Button>
              <Button asChild variant="outline">
                <Link to="/play/mlb">Lobby</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/twin">3D twin</Link>
              </Button>
            </>
          )}
        </div>
        <p className="mt-3 text-[11px] font-semibold text-ink-muted">
          Share:{" "}
          <code className="rounded bg-white px-1 comic-border text-[10px]">
            https://lighthouse-fantasy.vercel.app/play/mlb
          </code>
        </p>
      </div>

      <div className="mb-6 rounded-3xl comic-border comic-shadow bg-cream p-4">
        <p className="font-display text-lg font-bold">How Family Picks work</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm font-semibold text-ink-muted">
          <li>Add names — kids, spouse, whoever is at the table.</li>
          <li>Each week: one NFL team to win + one player.</li>
          <li>Lock when two or more are ready. Team win = 10, player adds points.</li>
          <li>Home Run League (Chad vs John) and classic NFL/CFB stay available below.</li>
        </ol>
      </div>

      <h2 className="mb-3 font-display text-lg font-bold">All sports</h2>
      <div className="grid gap-4 sm:grid-cols-1">
        {SPORT_ORDER.map((sport) => (
          <SportCard key={sport} sport={sport} league={leagues[sport]} />
        ))}
      </div>
    </AppShell>
  );
}
