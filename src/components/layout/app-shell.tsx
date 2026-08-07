import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CHURCH, APP } from "@/lib/fantasy/brand";
import { useFantasyStore } from "@/lib/fantasy/store";
import { cn } from "@/lib/utils";
import { Bell, BookOpen, Box, Home, Settings, Trophy } from "lucide-react";

const nav = [
  { to: "/", label: "Sports", icon: Home },
  { to: "/twin", label: "Twin", icon: Box },
  { to: "/trophies", label: "Cups", icon: Trophy },
  { to: "/rules", label: "Rules", icon: BookOpen },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

/** Avoid SSR/client persist mismatch until localStorage rehydrates. */
function useStoreHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const unsub = useFantasyStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useFantasyStore.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hydrated = useStoreHydrated();
  const unread = useFantasyStore(
    (s) => s.notifications.filter((n) => !n.read).length,
  );

  return (
    <div className="min-h-dvh bg-sky-wash text-ink">
      <header className="sticky top-0 z-40 border-b-[3px] border-ink bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-coral comic-border comic-shadow text-lg">
              🗼
            </span>
            <div>
              <p className="font-display text-lg font-bold leading-tight">{APP.name}</p>
              <p className="text-[11px] font-semibold text-ink-muted">{CHURCH.leagueName}</p>
            </div>
          </Link>
          <nav className="flex items-center gap-1">
            <Link
              to="/notifications"
              className={cn(
                "relative flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold",
                pathname.startsWith("/notifications")
                  ? "bg-ink text-cream"
                  : "text-ink-muted hover:bg-white",
              )}
            >
              <Bell className="size-4" />
              {hydrated && unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            {nav.map((item) => {
              const active =
                item.to === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.to);
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold",
                    active ? "bg-ink text-cream" : "text-ink-muted hover:bg-white",
                  )}
                >
                  <Icon className="size-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5 pb-24">
        {(title || subtitle) && (
          <div className="mb-5">
            {title && (
              <h1 className="font-display text-3xl font-bold tracking-tight text-ink flex items-center gap-2">
                <Trophy className="size-7 text-coral" aria-hidden />
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="mt-1 text-sm font-semibold text-ink-muted">{subtitle}</p>
            )}
          </div>
        )}
        {!hydrated ? (
          <p className="text-sm font-bold text-ink-muted">Loading your Beacon save…</p>
        ) : (
          children
        )}
      </main>

      <footer className="border-t-[3px] border-ink bg-cream px-4 py-4 text-center text-xs font-semibold text-ink-muted">
        {CHURCH.name} · {CHURCH.address}, {CHURCH.city}
        <br />
        {CHURCH.tagline} · Guest demo · No money league
      </footer>
    </div>
  );
}
