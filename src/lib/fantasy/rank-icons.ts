import type { RankTier } from "./types";

/** Trophy ladder: same person, gear upgrades by place (fellowship-friendly). */
export function placeToRankTier(place: number): RankTier {
  if (place <= 1) return "crown";
  if (place === 2) return "silver";
  if (place === 3) return "bronze";
  if (place <= 6) return "jersey";
  if (place <= 9) return "scrappy";
  return "lantern";
}

export const RANK_META: Record<
  RankTier,
  { label: string; emoji: string; frame: string; blurb: string }
> = {
  crown: {
    label: "Beacon Crown",
    emoji: "👑",
    frame: "from-amber-300 to-yellow-400",
    blurb: "Leading the lighthouse — glow strong!",
  },
  silver: {
    label: "Silver Medal",
    emoji: "🥈",
    frame: "from-slate-200 to-slate-400",
    blurb: "Second place shine",
  },
  bronze: {
    label: "Bronze Medal",
    emoji: "🥉",
    frame: "from-orange-300 to-amber-600",
    blurb: "Podium pride",
  },
  jersey: {
    label: "Solid Jersey",
    emoji: "👕",
    frame: "from-sky-300 to-sky-500",
    blurb: "Mid-table battler",
  },
  scrappy: {
    label: "Scrappy Fighter",
    emoji: "💪",
    frame: "from-coral-soft to-coral",
    blurb: "Still in the fight",
  },
  lantern: {
    label: "Lantern Duty",
    emoji: "🏮",
    frame: "from-violet-200 to-violet-400",
    blurb: "Underdog comic energy — keep swinging!",
  },
};
