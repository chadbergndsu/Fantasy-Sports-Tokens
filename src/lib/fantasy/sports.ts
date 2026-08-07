import type { SportId, SportMeta } from "./types";

export const SPORTS: Record<SportId, SportMeta> = {
  nfl: {
    id: "nfl",
    name: "NFL Football",
    shortName: "NFL",
    emoji: "🏈",
    tagline: "2026 season · draft then Sept kickoff",
    seasonLabel: "2026 NFL · 17 weeks",
    scoringLabel: "Full PPR · 1 QB, 2 RB, 2 WR, TE, FLEX, K, DST",
    accent: "coral",
  },
  cfb: {
    id: "cfb",
    name: "College Football",
    shortName: "CFB",
    emoji: "🎓",
    tagline: "2026 Saturdays · fellowship hall",
    seasonLabel: "2026 CFB · 14 weeks",
    scoringLabel: "Full PPR · college stars & team DST",
    accent: "sky",
  },
  mlb: {
    id: "mlb",
    name: "Home Run League",
    shortName: "HR League",
    emoji: "💥",
    tagline: "Chad vs John — pick 3 mashers each week",
    seasonLabel: "Weekly HR windows",
    scoringLabel: "Pick 3 hitters · score = home runs that week",
    accent: "cream",
  },
};

/** NFL first — Sept 2026 season prep */
export const SPORT_ORDER: SportId[] = ["nfl", "cfb", "mlb"];

/** Guest tester invite for Chad vs John HR derby */
export const MLB_TEST = {
  code: "BEACON-HR",
  defaultGuestName: "John",
  teamName: "John's Bombers",
  blurb: "Pick 3 players each week who will go yard. Most HRs wins the week.",
} as const;

export function isSportId(v: string): v is SportId {
  return v === "nfl" || v === "cfb" || v === "mlb";
}
