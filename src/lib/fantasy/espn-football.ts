/**
 * Free ESPN public scoreboard (no key) — NFL & CFB slate enrichment.
 * Soft-fails offline; fantasy scoring still uses Sleeper (NFL) / sim (CFB).
 */

export type FootballSlateKind = "nfl" | "cfb";

export interface FootballSlateGame {
  id: string;
  name: string;
  shortName: string;
  status: string;
  detail: string;
  home: string;
  away: string;
  homeScore: string | null;
  awayScore: string | null;
}

export interface FootballSlate {
  kind: FootballSlateKind;
  label: string;
  games: FootballSlateGame[];
  fetchedAt: string;
  source: "espn";
}

const ESPN = {
  nfl: "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard",
  cfb: "https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard",
} as const;

type EspnEvent = {
  id?: string;
  name?: string;
  shortName?: string;
  status?: { type?: { description?: string; detail?: string; state?: string } };
  competitions?: Array<{
    competitors?: Array<{
      homeAway?: string;
      team?: { displayName?: string; abbreviation?: string };
      score?: string;
    }>;
  }>;
};

function parseGames(raw: { events?: EspnEvent[] }): FootballSlateGame[] {
  const events = raw.events ?? [];
  return events.slice(0, 24).map((ev) => {
    const comps = ev.competitions?.[0]?.competitors ?? [];
    const home = comps.find((c) => c.homeAway === "home");
    const away = comps.find((c) => c.homeAway === "away");
    return {
      id: String(ev.id ?? ev.shortName ?? `${ev.name ?? "game"}-${home?.team?.abbreviation ?? "h"}-${away?.team?.abbreviation ?? "a"}`),
      name: ev.name ?? "Game",
      shortName: ev.shortName ?? ev.name ?? "Game",
      status: ev.status?.type?.state ?? "pre",
      detail:
        ev.status?.type?.detail ??
        ev.status?.type?.description ??
        "Scheduled",
      home: home?.team?.abbreviation ?? home?.team?.displayName ?? "HOME",
      away: away?.team?.abbreviation ?? away?.team?.displayName ?? "AWAY",
      homeScore: home?.score ?? null,
      awayScore: away?.score ?? null,
    };
  });
}

export async function fetchFootballSlate(
  kind: FootballSlateKind,
): Promise<FootballSlate> {
  const url = ESPN[kind];
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`ESPN ${kind} scoreboard ${res.status}`);
  }
  const raw = (await res.json()) as { events?: EspnEvent[] };
  return {
    kind,
    label: kind === "nfl" ? "NFL slate" : "CFB slate",
    games: parseGames(raw),
    fetchedAt: new Date().toISOString(),
    source: "espn",
  };
}
