import type { League, Player, PlayerResearchCard } from "./types";
import { allPlayers } from "./seed";
import { lineupScore } from "./coach";

const BUZZ = [
  "Buzzing in the fellowship hall after last week’s boom.",
  "Quiet floor — watch the snap count.",
  "Start/sit debates lighting up group chat.",
  "Beacon Bot says: stream if you need upside.",
  "Tape looks sharp; matchup is soft.",
  "Weather watch for outdoor slate.",
  "Trusted in the clutch for Cup races.",
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function buildResearchBoard(league: League): PlayerResearchCard[] {
  const owned = new Map<string, { teamId: string; name: string }>();
  for (const t of league.teams) {
    for (const s of t.roster) {
      if (s.playerId) owned.set(s.playerId, { teamId: t.id, name: t.name });
    }
  }

  const players = allPlayers(league.sport).filter((p) => !p.id.includes("-fill-"));
  // Show stars + free agents first
  const cards: PlayerResearchCard[] = players.map((player) => {
    const o = owned.get(player.id);
    const h = hash(`${player.id}-${league.sport}`);
    const percentOwned = o ? 100 : Math.min(95, 10 + (h % 40));
    const trend: PlayerResearchCard["trend"] =
      player.injury === "O" || player.injury === "IR"
        ? "cold"
        : player.projection >= 16
          ? "hot"
          : (h % 3 === 0
            ? "cold"
            : h % 3 === 1
              ? "steady"
              : "hot");
    return {
      player,
      ownedByTeamId: o?.teamId ?? null,
      ownedByName: o?.name ?? null,
      percentOwned,
      trend,
      buzz: BUZZ[h % BUZZ.length]!,
      startScore: lineupScore(player, league.currentWeek),
    };
  });

  return cards.sort((a, b) => b.startScore - a.startScore);
}

export function searchPlayers(
  cards: PlayerResearchCard[],
  q: string,
  pos: string | "ALL",
): PlayerResearchCard[] {
  const query = q.trim().toLowerCase();
  return cards.filter((c) => {
    if (pos !== "ALL" && c.player.position !== pos) return false;
    if (!query) return true;
    return (
      c.player.name.toLowerCase().includes(query) ||
      c.player.team.toLowerCase().includes(query)
    );
  });
}

export function freeAgentResearch(league: League): PlayerResearchCard[] {
  return buildResearchBoard(league).filter((c) => !c.ownedByTeamId);
}

export type { Player };
