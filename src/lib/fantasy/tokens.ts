import type { FaAuction, FaBid, Player, Team } from "./types";

/** Highest bid wins. Ties → earlier bid wins. */
export function winningBid(bids: FaBid[]): FaBid | null {
  if (bids.length === 0) return null;
  return [...bids].sort((a, b) => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    return a.at.localeCompare(b.at);
  })[0]!;
}

export function canBid(
  team: Team,
  amount: number,
  existingOnPlayer: number,
): { ok: boolean; error?: string } {
  if (amount < 1) return { ok: false, error: "Bid at least 1 Beacon Token" };
  if (!Number.isInteger(amount)) return { ok: false, error: "Whole tokens only" };
  const available = team.beaconTokens + existingOnPlayer;
  if (amount > available) {
    return { ok: false, error: `Only ${available} tokens available` };
  }
  return { ok: true };
}

/** CPU places a competitive bid sometimes (demo). */
export function cpuBidAmount(
  team: Team,
  player: Player,
  highBid: number,
): number | null {
  if (team.isUser) return null;
  if (team.beaconTokens < 1) return null;
  // Prefer high projection bargains
  const interest = player.projection >= 12 ? 0.7 : player.projection >= 8 ? 0.4 : 0.15;
  let h = 0;
  const s = `${team.id}-${player.id}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  if ((h % 100) / 100 > interest) return null;
  const max = Math.min(team.beaconTokens, Math.max(1, Math.floor(player.projection / 2)));
  const bid = Math.min(max, highBid + 1 + (h % 3));
  if (bid > team.beaconTokens) return null;
  if (bid <= highBid) return null;
  return bid;
}

export function openAuction(playerId: string): FaAuction {
  return {
    playerId,
    bids: [],
    endsAt: new Date(Date.now() + 60_000).toISOString(),
    resolved: false,
    winnerTeamId: null,
    winningAmount: null,
  };
}
