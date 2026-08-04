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
    name: "MLB Baseball",
    shortName: "MLB",
    emoji: "⚾",
    tagline: "Beacon diamond — live now for buddy testing",
    seasonLabel: "MLB weekly periods",
    scoringLabel: "H2H points · pitchers + hitters · invite BEACON-MLB",
    accent: "cream",
  },
};

/** MLB first — current focus for friend testing */
export const SPORT_ORDER: SportId[] = ["mlb", "nfl", "cfb"];

/** Guest tester invite for MLB buddy demos */
export const MLB_TEST = {
  code: "BEACON-MLB",
  defaultGuestName: "John",
  teamName: "John's Diamond Crew",
  blurb: "Same Wi‑Fi or localhost — join MLB in one tap, no account required.",
} as const;

export function isSportId(v: string): v is SportId {
  return v === "nfl" || v === "cfb" || v === "mlb";
}
