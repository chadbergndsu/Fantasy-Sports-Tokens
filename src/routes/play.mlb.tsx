import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { MLB_TEST } from "@/lib/fantasy/sports";

export const Route = createFileRoute("/play/mlb")({
  component: PlayMlbPage,
});

/**
 * Chad vs John Home Run League entry.
 */
function PlayMlbPage() {
  const navigate = useNavigate();
  const hr = useFantasyStore((s) => s.hrDerby);
  const joinHrDerby = useFantasyStore((s) => s.joinHrDerby);
  const setHrActiveSide = useFantasyStore((s) => s.setHrActiveSide);
  const importHrPicks = useFantasyStore((s) => s.importHrPicks);

  // Auto-import a buddy's picks when opened from a shared ?hr=<code> link,
  // then head to the picks page to make your own selections.
  useEffect(() => {
    if (typeof globalThis.window === "undefined") return;
    const match = /[?&]hr=([^&#]+)/.exec(globalThis.window.location.search);
    if (!match?.[1]) return;
    const res = importHrPicks(match[1]);
    if (res.ok) {
      toast.success(
        `Imported ${res.name}'s ${res.count} pick${res.count === 1 ? "" : "s"} (week ${res.week})`,
      );
      void navigate({ to: "/sport/$sportId/picks", params: { sportId: "mlb" } });
    } else {
      toast.error(res.error ?? "Could not import buddy picks");
    }
    const url = new URL(globalThis.window.location.href);
    url.searchParams.delete("hr");
    globalThis.window.history.replaceState({}, "", url.toString());
  }, [importHrPicks, navigate]);

  const enter = (side: "chad" | "john", name: string) => {
    const res = joinHrDerby(side, name);
    if (!res.ok) {
      toast.error(res.error ?? "Could not join");
      return;
    }
    toast.success(`${name} is in — pick 3 mashers!`);
    void navigate({ to: "/sport/$sportId/picks", params: { sportId: "mlb" } });
  };

  return (
    <AppShell
      title="Home Run League"
      subtitle="Chad vs John · pick 3 hitters · most HRs win the week"
    >
      <div className="rounded-3xl comic-border comic-shadow bg-gradient-to-br from-amber-100 via-cream to-sky/30 p-6">
        <p className="text-5xl" aria-hidden>
          💥
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold">LBC Beacon HR League</h2>
        <p className="mt-1 text-sm font-semibold text-ink-muted">{MLB_TEST.blurb}</p>
        <p className="mt-3 text-xs font-bold">
          Code <span className="font-mono text-coral">{MLB_TEST.code}</span> · Week{" "}
          {hr.currentWeek} of {hr.totalWeeks} · 3 picks each
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={() => enter("chad", "Chad")}
          >
            I&apos;m Chad
          </Button>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            className="w-full"
            onClick={() => enter("john", "John")}
          >
            I&apos;m John
          </Button>
        </div>

        {hr.joined && (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-bold">
              Active: {hr.sides[hr.activeSide].displayName} · switch anytime
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setHrActiveSide("chad");
                  void navigate({ to: "/sport/$sportId/picks", params: { sportId: "mlb" } });
                }}
              >
                Play as Chad
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setHrActiveSide("john");
                  void navigate({ to: "/sport/$sportId/picks", params: { sportId: "mlb" } });
                }}
              >
                Play as John
              </Button>
              <Button asChild size="sm">
                <Link to="/sport/$sportId/scoreboard" params={{ sportId: "mlb" }}>
                  Scoreboard
                </Link>
              </Button>
            </div>
          </div>
        )}

        <ol className="mt-6 list-decimal space-y-1 pl-5 text-xs font-semibold text-ink-muted">
          <li>Each of you picks <strong>3 hitters</strong> for the week.</li>
          <li>When both have 3, hit <strong>Lock &amp; score week</strong>.</li>
          <li>Whoever&apos;s three guys hit more home runs wins the week.</li>
          <li>Season track: week wins + total bombs. Fellowship first.</li>
        </ol>
      </div>
    </AppShell>
  );
}
