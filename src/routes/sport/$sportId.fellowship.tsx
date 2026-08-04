import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { LeagueNav } from "@/components/fantasy/league-nav";
import { Button } from "@/components/ui/button";
import { useFantasyStore } from "@/lib/fantasy/store";
import { isSportId, SPORTS } from "@/lib/fantasy/sports";
import { VERSES } from "@/lib/fantasy/bible";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sport/$sportId/fellowship")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) throw redirect({ to: "/" });
  },
  component: FellowshipPage,
});

function FellowshipPage() {
  const { sportId } = Route.useParams();
  const sport = isSportId(sportId) ? sportId : "nfl";
  const league = useFantasyStore((s) => s.leagues[sport]);
  const postChat = useFantasyStore((s) => s.postChat);
  const pinVerse = useFantasyStore((s) => s.pinVerse);
  const toggleWatchRsvp = useFantasyStore((s) => s.toggleWatchRsvp);
  const [text, setText] = useState("");
  const path = `/sport/${sport}/fellowship`;
  const meta = SPORTS[sport];

  const pinned = league.chat.find((m) => m.id === league.pinnedVerseId);
  const rsvpCount = Object.values(league.watchParty.rsvps).filter(Boolean).length;
  const youGoing = league.userTeamId
    ? Boolean(league.watchParty.rsvps[league.userTeamId])
    : false;

  if (!isSportId(sportId)) return null;

  return (
    <AppShell
      title="Fellowship"
      subtitle={`${meta.emoji} Chat · verse pins · after-service watch party`}
    >
      <LeagueNav sport={sport} path={path} />

      {pinned && (
        <div className="mb-4 rounded-3xl comic-border comic-shadow bg-gradient-to-br from-amber-100 to-cream p-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">
            Pinned verse
          </p>
          <p className="mt-1 font-display text-lg font-bold">{pinned.verseRef}</p>
          <p className="mt-1 text-sm font-semibold italic text-ink">{pinned.text}</p>
        </div>
      )}

      <section className="mb-4 rounded-3xl comic-border comic-shadow bg-sky/30 p-4">
        <p className="font-display text-lg font-bold">{league.watchParty.title}</p>
        <p className="text-sm font-semibold text-ink-muted">{league.watchParty.whenLabel}</p>
        <p className="mt-1 text-xs font-bold">{rsvpCount} going · snacks in the fellowship hall</p>
        <Button
          className="mt-3"
          type="button"
          variant={youGoing ? "secondary" : "default"}
          disabled={!league.joined}
          onClick={() => {
            toggleWatchRsvp(sport);
            toast.message(youGoing ? "RSVP cleared" : "See you after service!");
          }}
        >
          {youGoing ? "Cancel RSVP" : "RSVP after service"}
        </Button>
      </section>

      <section className="mb-4">
        <p className="mb-2 font-display text-sm font-bold">Pin a verse</p>
        <div className="flex flex-wrap gap-2">
          {VERSES.map((v) => (
            <Button
              key={v.id}
              size="sm"
              variant="outline"
              type="button"
              disabled={!league.joined}
              onClick={() => {
                pinVerse(sport, v.id);
                toast.success(`Pinned ${v.ref}`);
              }}
            >
              {v.ref}
            </Button>
          ))}
        </div>
      </section>

      <section className="mb-3 rounded-3xl comic-border comic-shadow bg-white">
        <div className="max-h-80 space-y-2 overflow-y-auto p-3">
          {[...league.chat].reverse().map((m) => (
            <div
              key={m.id}
              className={cn(
                "rounded-2xl px-3 py-2 text-sm",
                m.kind === "verse" && "bg-amber-50 comic-border",
                m.kind === "system" && "bg-cream text-ink-muted",
                m.kind === "rsvp" && "bg-sky/20",
                m.kind === "chat" && "bg-cream/80",
              )}
            >
              <p className="text-[10px] font-bold uppercase text-ink-muted">
                {m.author}
                {m.kind === "verse" && m.verseRef ? ` · ${m.verseRef}` : ""}
                {m.kind === "system" ? " · system" : ""}
              </p>
              <p className={cn("font-semibold", m.kind === "verse" && "italic")}>{m.text}</p>
            </div>
          ))}
        </div>
        <form
          className="flex gap-2 border-t-[3px] border-ink p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!league.joined) {
              toast.error("Join the league to chat");
              return;
            }
            postChat(sport, text);
            setText("");
          }}
        >
          <input
            className="min-w-0 flex-1 rounded-2xl comic-border px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-sky"
            placeholder="Encourage the league…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!league.joined}
          />
          <Button type="submit" disabled={!league.joined}>
            Send
          </Button>
        </form>
      </section>
    </AppShell>
  );
}
