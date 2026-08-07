/**
 * Beacon League football scoring — official PPR rules we own.
 * Box-score → points; demo sim can still use projection variance until live feeds land.
 */

export interface FootballStatLine {
  passYds?: number;
  passTd?: number;
  passInt?: number;
  rushYds?: number;
  rushTd?: number;
  receptions?: number;
  recYds?: number;
  recTd?: number;
  fumblesLost?: number;
  /** Kicker */
  patMade?: number;
  fg0_39?: number;
  fg40_49?: number;
  fg50Plus?: number;
  /** Team DST */
  dstSack?: number;
  dstInt?: number;
  dstFumbleRec?: number;
  dstTd?: number;
  dstSafety?: number;
  dstPointsAllowed?: number;
}

/** Standard half/full PPR — Beacon uses full PPR. */
export const PPR_RULES = {
  passYdsPerPoint: 25,
  passTd: 4,
  passInt: -2,
  rushYdsPerPoint: 10,
  rushTd: 6,
  reception: 1,
  recYdsPerPoint: 10,
  recTd: 6,
  fumbleLost: -2,
  patMade: 1,
  fg0_39: 3,
  fg40_49: 4,
  fg50Plus: 5,
  dstSack: 1,
  dstInt: 2,
  dstFumbleRec: 2,
  dstTd: 6,
  dstSafety: 2,
} as const;

function ydsPoints(yds: number, per: number): number {
  return yds / per;
}

/** Points allowed bands for DST (Yahoo-style). */
export function dstPointsAllowedScore(pa: number): number {
  if (pa === 0) return 10;
  if (pa <= 6) return 7;
  if (pa <= 13) return 4;
  if (pa <= 20) return 1;
  if (pa <= 27) return 0;
  if (pa <= 34) return -1;
  return -4;
}

/** Score a single player/DST from a box-score line. Rounded to 1 decimal. */
export function scorePpr(stats: FootballStatLine): number {
  let pts = 0;
  pts += ydsPoints(stats.passYds ?? 0, PPR_RULES.passYdsPerPoint);
  pts += (stats.passTd ?? 0) * PPR_RULES.passTd;
  pts += (stats.passInt ?? 0) * PPR_RULES.passInt;
  pts += ydsPoints(stats.rushYds ?? 0, PPR_RULES.rushYdsPerPoint);
  pts += (stats.rushTd ?? 0) * PPR_RULES.rushTd;
  pts += (stats.receptions ?? 0) * PPR_RULES.reception;
  pts += ydsPoints(stats.recYds ?? 0, PPR_RULES.recYdsPerPoint);
  pts += (stats.recTd ?? 0) * PPR_RULES.recTd;
  pts += (stats.fumblesLost ?? 0) * PPR_RULES.fumbleLost;
  pts += (stats.patMade ?? 0) * PPR_RULES.patMade;
  pts += (stats.fg0_39 ?? 0) * PPR_RULES.fg0_39;
  pts += (stats.fg40_49 ?? 0) * PPR_RULES.fg40_49;
  pts += (stats.fg50Plus ?? 0) * PPR_RULES.fg50Plus;
  pts += (stats.dstSack ?? 0) * PPR_RULES.dstSack;
  pts += (stats.dstInt ?? 0) * PPR_RULES.dstInt;
  pts += (stats.dstFumbleRec ?? 0) * PPR_RULES.dstFumbleRec;
  pts += (stats.dstTd ?? 0) * PPR_RULES.dstTd;
  pts += (stats.dstSafety ?? 0) * PPR_RULES.dstSafety;
  if (stats.dstPointsAllowed != null) {
    pts += dstPointsAllowedScore(stats.dstPointsAllowed);
  }
  return Math.round(pts * 10) / 10;
}

export const PPR_RULE_BLURB =
  "Full PPR: 1 pt/reception · 1/10 rush & rec yds · 1/25 pass yds · 4 pass TD · 6 rush/rec TD · −2 INT / fumble lost";
