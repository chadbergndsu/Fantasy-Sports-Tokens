import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const links = [
  { to: "/family", label: "Home" },
  { to: "/family/picks", label: "Picks" },
  { to: "/family/board", label: "Board" },
] as const;

export function FamilyNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="mb-5 space-y-2">
      <p className="font-display text-sm font-bold text-ink-muted">
        🏈 Family Pick League
      </p>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => {
          const active =
            l.to === "/family"
              ? pathname === "/family" || pathname === "/play/family"
              : pathname.startsWith(l.to);
          return (
            <Link
              key={l.to}
              to={l.to}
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
    </div>
  );
}
