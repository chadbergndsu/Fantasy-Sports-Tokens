import { Link } from "@tanstack/react-router";
import { SPORTS } from "@/lib/fantasy/sports";
import type { SportId } from "@/lib/fantasy/types";
import { cn } from "@/lib/utils";

const standardRows = [
  [
    { suffix: "", label: "Home" },
    { suffix: "/ready", label: "Ready" },
    { suffix: "/scoreboard", label: "Live" },
    { suffix: "/standings", label: "Standings" },
    { suffix: "/matchups", label: "Matchups" },
    { suffix: "/roster", label: "Roster" },
  ],
  [
    { suffix: "/coach", label: "Coach" },
    { suffix: "/research", label: "Research" },
    { suffix: "/draft", label: "Draft" },
    { suffix: "/free-agents", label: "Tokens" },
    { suffix: "/trades", label: "Trades" },
  ],
  [
    { suffix: "/insights", label: "League IQ" },
    { suffix: "/power", label: "Power" },
    { suffix: "/awards", label: "Awards" },
    { suffix: "/activity", label: "Pulse" },
    { suffix: "/fellowship", label: "Chat" },
    { suffix: "/recap", label: "Recap" },
    { suffix: "/commissioner", label: "Commish" },
  ],
] as const;

/** Home Run League — Chad vs John pick-3 */
const hrRows = [
  [
    { suffix: "", label: "Home" },
    { suffix: "/picks", label: "Pick 3" },
    { suffix: "/scoreboard", label: "Board" },
    { suffix: "/fellowship", label: "Chat" },
  ],
] as const;

function NavRow({
  links,
  path,
  base,
}: {
  links: readonly { suffix: string; label: string }[];
  path: string;
  base: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {links.map((l) => {
        const to = `${base}${l.suffix}`;
        const active =
          path === to ||
          (l.suffix === "" && (path === base || path === `${base}/`)) ||
          (l.suffix !== "" && path.startsWith(to));
        return (
          <Link
            key={l.suffix || "home"}
            to={to}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-bold comic-border",
              active ? "bg-ink text-cream" : "bg-white text-ink hover:bg-cream",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}

export function LeagueNav({ sport, path }: { sport: SportId; path: string }) {
  const meta = SPORTS[sport];
  const base = `/sport/${sport}`;
  const rows = sport === "mlb" ? hrRows : standardRows;
  return (
    <div className="mb-5 space-y-2">
      <p className="font-display text-sm font-bold text-ink-muted">
        {meta.emoji} {meta.name}
      </p>
      {rows.map((links, i) => (
        <NavRow key={i} links={links} path={path} base={base} />
      ))}
    </div>
  );
}
