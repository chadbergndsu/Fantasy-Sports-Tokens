import type { SportId, SportMeta } from "./types";

export const SPORTS: Record<SportId, SportMeta> = {
  nfl: {
    id: "nfl",
    name: "NFL Football",
    shortName: "NFL",
    emoji: "🏈",
    tagline: "Sunday fellowship + Monday scores",
    seasonLabel: "NFL season weeks",
    scoringLabel: "PPR · 1 QB, 2 RB, 2 WR, TE, FLEX, K, DST",
    accent: "coral",
  },
  cfb: {
    id: "cfb",
    name: "College Football",
    shortName: "CFB",
    emoji: "🎓",
    tagline: "Saturday rivalry energy",
    seasonLabel: "College football weeks",
    scoringLabel: "PPR · college stars & team DST",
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

/** MLB / HR League first — buddy testing focus */
export const SPORT_ORDER: SportId[] = ["mlb", "nfl", "cfb"];

/** Guest tester invite for Chad vs John HR derby */
export const MLB_TEST = {
  code: "BEACON-HR",
  defaultGuestName: "John",
  teamName: "John's Bombers",
  blurb: "Pick 3 players each week who will go yard. Most HRs wins the week.",
} as const;

/** Family weekly NFL pick: one team + one player */
export const FAMILY_TEST = {
  code: "BEACON-FAM",
  blurb: "Each week pick one NFL team to win and one player. Highest score wins the week.",
} as const;

export function isSportId(v: string): v is SportId {
  return v === "nfl" || v === "cfb" || v === "mlb";
}
