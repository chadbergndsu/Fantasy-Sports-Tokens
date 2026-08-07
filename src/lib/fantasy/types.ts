/** Supported sports — each is its own Yahoo-style league. */
export type SportId = "nfl" | "cfb" | "mlb";

export type PositionNFL = "QB" | "RB" | "WR" | "TE" | "K" | "DST" | "FLEX" | "BN";
export type PositionCFB = "QB" | "RB" | "WR" | "TE" | "K" | "DST" | "FLEX" | "BN";
export type PositionMLB = "P" | "C" | "1B" | "2B" | "3B" | "SS" | "OF" | "UTIL" | "BN";
export type Position = PositionNFL | PositionCFB | PositionMLB;

export type RankTier =
  | "crown" // 1st
  | "silver" // 2nd
  | "bronze" // 3rd
  | "jersey" // 4–6
  | "scrappy" // 7–9
  | "lantern"; // 10+

export type DraftStatus = "idle" | "live" | "complete";

export interface SportMeta {
  id: SportId;
  name: string;
  shortName: string;
  emoji: string;
  tagline: string;
  seasonLabel: string;
  scoringLabel: string;
  accent: string;
}

export type InjuryStatus = "Q" | "O" | "IR" | null;

export interface Player {
  id: string;
  name: string;
  team: string;
  position: string;
  sport: SportId;
  /** Baseline weekly projection for demo sim */
  projection: number;
  /** Demo injury flag — lowers start/sit score */
  injury?: InjuryStatus;
}

export interface RosterSlot {
  slot: string;
  playerId: string | null;
}

export interface Team {
  id: string;
  name: string;
  ownerName: string;
  isUser: boolean;
  /** Cartoon skin tone / shirt color key */
  avatarHue: number;
  roster: RosterSlot[];
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  /** Season Beacon Tokens for free-agent bids — NOT money / FAAB dollars */
  beaconTokens: number;
}

export interface MatchupScore {
  teamId: string;
  points: number;
  playerPoints: Record<string, number>;
  /** Projected final if games still going */
  projected?: number;
}

export interface Matchup {
  id: string;
  week: number;
  home: MatchupScore;
  away: MatchupScore;
  complete: boolean;
  /** True once W/L/PF/PA applied to teams (idempotent settle) */
  settled?: boolean;
  /** 0–100 live progress for demo scoreboard (Yahoo-beating feel) */
  liveProgress?: number;
  gamesLive?: number;
  gamesTotal?: number;
}

export interface DraftPick {
  overall: number;
  round: number;
  pickInRound: number;
  teamId: string;
  playerId: string;
  auto: boolean;
  at: string;
}

export interface DraftState {
  status: DraftStatus;
  /** Seconds on the clock when a pick starts */
  secondsPerPick: number;
  /** Live countdown remaining */
  secondsLeft: number;
  /** 0-based index into pickQueue */
  pickIndex: number;
  /** Snake order of team ids for each overall pick */
  pickQueue: string[];
  picks: DraftPick[];
  rounds: number;
  /**
   * Seats claimed by humans on draft night — CPU must not auto-pick these
   * between picks (clock expiry still auto-fills so the board never stalls).
   */
  humanSeatIds?: string[];
  /** Commish / clock phone paused the draft */
  paused?: boolean;
}

export interface FaBid {
  id: string;
  playerId: string;
  teamId: string;
  amount: number;
  at: string;
}

/** Open free-agent auction for one player */
export interface FaAuction {
  playerId: string;
  bids: FaBid[];
  /** ISO end time — demo resolves on claim or force resolve */
  endsAt: string;
  resolved: boolean;
  winnerTeamId: string | null;
  winningAmount: number | null;
}

export type ChatKind = "chat" | "verse" | "system" | "rsvp";

export interface ChatMessage {
  id: string;
  sport: SportId;
  kind: ChatKind;
  author: string;
  teamId: string | null;
  text: string;
  /** Optional scripture ref for verse pins */
  verseRef?: string;
  at: string;
}

export interface WatchParty {
  title: string;
  afterService: boolean;
  whenLabel: string;
  /** teamId → going */
  rsvps: Record<string, boolean>;
}

export type TradeStatus = "pending" | "accepted" | "rejected" | "cancelled";

export interface TradeOffer {
  id: string;
  sport: SportId;
  fromTeamId: string;
  toTeamId: string;
  offerPlayerIds: string[];
  requestPlayerIds: string[];
  status: TradeStatus;
  at: string;
  note?: string;
}

export interface WeekBibleRecap {
  week: number;
  title: string;
  story: string;
  verseRef: string;
  verseText: string;
}

export interface Trophy {
  id: string;
  sport: SportId;
  title: string;
  emoji: string;
  teamId: string | null;
  seasonLabel: string;
  blurb: string;
}

export interface AppNotification {
  id: string;
  sport: SportId | null;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href?: string;
}

/** Football season lifecycle for NFL/CFB (MLB shell may stay regular). */
export type LeaguePhase = "preseason" | "draft" | "regular" | "playoffs";

export interface League {
  id: string;
  sport: SportId;
  name: string;
  /** Invite-style code (demo) */
  code: string;
  teamCount: number;
  currentWeek: number;
  totalWeeks: number;
  /** Calendar year for this season (e.g. 2026) */
  seasonYear: number;
  /** preseason = undrafted Week 1 ready; draft while live; regular after draft */
  phase: LeaguePhase;
  /** Top N make Lighthouse Cup / playoffs */
  playoffSpots: number;
  teams: Team[];
  matchups: Matchup[];
  freeAgents: string[];
  joined: boolean;
  /** User's team id when joined */
  userTeamId: string | null;
  draft: DraftState;
  /** Active / recent FA auctions */
  faAuctions: FaAuction[];
  chat: ChatMessage[];
  watchParty: WatchParty;
  pinnedVerseId: string | null;
  trades: TradeOffer[];
  weekRecaps: WeekBibleRecap[];
  /** Commissioner / league ops */
  lineupsLocked: boolean;
  commissionerNote: string | null;
  activity: ActivityItem[];
}

export type ActivityKind =
  | "score"
  | "trade"
  | "waiver"
  | "chat"
  | "draft"
  | "award"
  | "commissioner"
  | "system";

export interface ActivityItem {
  id: string;
  sport: SportId;
  kind: ActivityKind;
  title: string;
  body: string;
  at: string;
  href?: string;
}

export interface WeeklyAwards {
  week: number;
  highScoreTeamId: string;
  highScore: number;
  closestMatchupId: string;
  closestMargin: number;
  blowoutMatchupId: string;
  blowoutMargin: number;
  benchBossTeamId: string;
  benchPoints: number;
}

export interface PlayerResearchCard {
  player: Player;
  ownedByTeamId: string | null;
  ownedByName: string | null;
  percentOwned: number;
  trend: "hot" | "steady" | "cold";
  buzz: string;
  startScore: number;
}

export interface AppProfile {
  displayName: string;
  guest: boolean;
}

export interface FantasyState {
  version: number;
  profile: AppProfile;
  leagues: Record<SportId, League>;
  /** Chad vs John weekly HR picks (MLB mode) — shape in hr-derby.ts */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  hrDerby: any;
  /** Which sport hub card was last opened */
  lastSport: SportId | null;
  notifications: AppNotification[];
  trophies: Trophy[];
  /**
   * Device-local: only this phone should call draftTick (multi-phone rooms).
   * Not part of synced League — each device keeps its own flag.
   */
  draftClockHost: Partial<Record<"nfl" | "cfb", boolean>>;
}

export interface StandingRow {
  place: number;
  team: Team;
  gb: number;
  rankTier: RankTier;
  pct: number;
  /** Inside playoff cut line */
  inPlayoffs: boolean;
}

export interface PowerRankRow {
  rank: number;
  prevHint: number;
  team: Team;
  score: number;
  blurb: string;
}

export interface StartSitAdvice {
  playerId: string;
  name: string;
  position: string;
  slot: string;
  isStarter: boolean;
  score: number;
  action: "start" | "sit" | "flex" | "bench";
  reason: string;
}

/** Starting Beacon Tokens for every team each season */
export const BEACON_TOKEN_START = 100;
export const DRAFT_SECONDS = 30;
export const PLAYOFF_SPOTS = 6;
