import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { cn } from "@/lib/utils";
import { safeInternalHref } from "@/lib/utils/safe-href";

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
});

function NotificationsPage() {
  const notifications = useFantasyStore((s) => s.notifications);
  const markRead = useFantasyStore((s) => s.markNotificationRead);
  const markAll = useFantasyStore((s) => s.markAllNotificationsRead);

  return (
    <AppShell title="Notifications" subtitle="League alerts · local demo">
      <div className="mb-3 flex justify-end">
        <Button size="sm" variant="secondary" type="button" onClick={() => markAll()}>
          Mark all read
        </Button>
      </div>
      <ul className="space-y-2">
        {notifications.map((n) => (
          <li
            key={n.id}
            className={cn(
              "rounded-3xl comic-border p-3",
              n.read ? "bg-white" : "bg-coral-soft comic-shadow",
            )}
          >
            <p className="font-display text-sm font-bold">{n.title}</p>
            <p className="text-xs font-semibold text-ink-muted">{n.body}</p>
            <div className="mt-2 flex gap-2">
              {!n.read && (
                <Button size="sm" variant="outline" type="button" onClick={() => markRead(n.id)}>
                  Mark read
                </Button>
              )}
              {safeInternalHref(n.href) && (
                <Link
                  to={safeInternalHref(n.href)!}
                  className="inline-flex h-9 items-center rounded-xl comic-border bg-cream px-3 text-xs font-bold"
                >
                  Open
                </Link>
              )}
            </div>
          </li>
        ))}
        {notifications.length === 0 && (
          <li className="text-sm font-bold text-ink-muted">All quiet in the tower.</li>
        )}
      </ul>
    </AppShell>
  );
}
