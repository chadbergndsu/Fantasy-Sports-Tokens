import type {
  ActivityItem,
  ChatMessage,
  League,
  LeaguePhase,
  Player,
  SportId,
  Team,
  Trophy,
  WeekBibleRecap,
} from "./types";
import { BEACON_TOKEN_START, PLAYOFF_SPOTS } from "./types";
import { simPlayerPoints, scoreTeamWeek } from "./logic";
import { draftFromRosterFill, emptyDraft } from "./draft-live";
import { randomVerse, VERSES } from "./bible";
import { CFB_2026, NFL_2026 } from "./season";

const TEAM_NAMES: Record<SportId, string[]> = {
  nfl: [
    "Beacon Blitz",
    "Harmony High-Fives",
    "Dawsonville Dawgs",
    "Lighthouse Legion",
    "Fellowship Force",
    "Praise Passers",
    "Grace Gridiron",
    "Sunday Scramblers",
    "Coral Crushers",
    "Lantern Linebackers",
  ],
  cfb: [
    "Campus Crusaders",
    "Tailgate Titans",
    "Rivalry Runners",
    "Saturday Saints",
    "Bulldog Blessings",
    "Gameday Glow",
    "Marching Mercy",
    "Endzone Echoes",
    "Cheerful Chargers",
    "Victory Verse",
  ],
  mlb: [
    "Diamond Disciples",
    "Home Run Hope",
    "Slider Saints",
    "Pinch-Hit Praise",
    "Curveball Crew",
    "Extra-Inning Joy",
    "Box Score Blessings",
    "Glove & Gospel",
    "Walk-Off Witness",
    "Bullpen Buddies",
  ],
};

/** Demo placeholder managers — Ready checklist treats these as not yet named. */
export const SEED_OWNER_NAMES = [
  "Pastor Mike",
  "Sister Joy",
  "Deacon Ray",
  "Coach Amy",
  "Youth Ben",
  "Choir Kim",
  "Usher Dan",
  "Small Group Lea",
  "Nursery Sam",
  "You",
] as const;

const OWNERS = SEED_OWNER_NAMES;

/**
 * Fantasy-relevant NFL pool (demo, not a live feed).
 * ~200 named players so 10 × 12-slot rosters leave a deep free-agent board.
 */
const NFL_PLAYERS: Omit<Player, "sport">[] = [
  // QB
  { id: "n1", name: "J. Allen", team: "BUF", position: "QB", projection: 22 },
  { id: "n2", name: "P. Mahomes", team: "KC", position: "QB", projection: 21 },
  { id: "n3", name: "L. Jackson", team: "BAL", position: "QB", projection: 20 },
  { id: "n32", name: "J. Hurts", team: "PHI", position: "QB", projection: 20 },
  { id: "n33", name: "C. Stroud", team: "HOU", position: "QB", projection: 18 },
  { id: "n41", name: "J. Burrow", team: "CIN", position: "QB", projection: 19 },
  { id: "n42", name: "J. Daniels", team: "WAS", position: "QB", projection: 19 },
  { id: "n43", name: "B. Mayfield", team: "TB", position: "QB", projection: 17 },
  { id: "n44", name: "D. Prescott", team: "DAL", position: "QB", projection: 17 },
  { id: "n45", name: "T. Tagovailoa", team: "MIA", position: "QB", projection: 16 },
  { id: "n46", name: "J. Herbert", team: "LAC", position: "QB", projection: 17 },
  { id: "n47", name: "K. Murray", team: "ARI", position: "QB", projection: 16 },
  { id: "n48", name: "J. Goff", team: "DET", position: "QB", projection: 16 },
  { id: "n49", name: "B. Purdy", team: "SF", position: "QB", projection: 16 },
  { id: "n50", name: "M. Stafford", team: "LAR", position: "QB", projection: 15 },
  { id: "n51", name: "A. Rodgers", team: "PIT", position: "QB", projection: 14 },
  { id: "n52", name: "S. Darnold", team: "SEA", position: "QB", projection: 15 },
  { id: "n53", name: "B. Nix", team: "DEN", position: "QB", projection: 15 },
  { id: "n54", name: "C. Williams", team: "CHI", position: "QB", projection: 14 },
  { id: "n55", name: "T. Lawrence", team: "JAX", position: "QB", projection: 14 },
  { id: "n56", name: "G. Smith", team: "LV", position: "QB", projection: 13 },
  { id: "n57", name: "M. Jones", team: "SF", position: "QB", projection: 12 },
  { id: "n58", name: "J. Love", team: "GB", position: "QB", projection: 16 },
  { id: "n59", name: "D. Jones", team: "IND", position: "QB", projection: 14 },
  { id: "n60", name: "A. Richardson", team: "IND", position: "QB", projection: 13 },
  // RB
  { id: "n4", name: "C. McCaffrey", team: "SF", position: "RB", projection: 19 },
  { id: "n5", name: "B. Hall", team: "NYJ", position: "RB", projection: 15 },
  { id: "n6", name: "S. Barkley", team: "PHI", position: "RB", projection: 18 },
  { id: "n7", name: "J. Gibbs", team: "DET", position: "RB", projection: 16 },
  { id: "n8", name: "D. Henry", team: "BAL", position: "RB", projection: 15 },
  { id: "n24", name: "A. Kamara", team: "NO", position: "RB", projection: 14 },
  { id: "n25", name: "D. Achane", team: "MIA", position: "RB", projection: 14 },
  { id: "n29", name: "K. Williams", team: "LAR", position: "RB", projection: 13 },
  { id: "n35", name: "R. White", team: "TB", position: "RB", projection: 12 },
  { id: "n40", name: "J. Conner", team: "ARI", position: "RB", projection: 12 },
  { id: "n61", name: "B. Robinson", team: "ATL", position: "RB", projection: 15 },
  { id: "n62", name: "J. Taylor", team: "IND", position: "RB", projection: 15 },
  { id: "n63", name: "J. Jacobs", team: "GB", position: "RB", projection: 14 },
  { id: "n64", name: "K. Walker III", team: "SEA", position: "RB", projection: 13 },
  { id: "n65", name: "T. Pollard", team: "TEN", position: "RB", projection: 12 },
  { id: "n66", name: "J. Cook", team: "BUF", position: "RB", projection: 13 },
  { id: "n67", name: "A. Jones", team: "MIN", position: "RB", projection: 12 },
  { id: "n68", name: "D. Montgomery", team: "DET", position: "RB", projection: 12 },
  { id: "n69", name: "C. Hubbard", team: "CAR", position: "RB", projection: 12 },
  { id: "n70", name: "R. Stevenson", team: "NE", position: "RB", projection: 11 },
  { id: "n71", name: "N. Chubb", team: "HOU", position: "RB", projection: 11 },
  { id: "n72", name: "Z. Charbonnet", team: "SEA", position: "RB", projection: 10 },
  { id: "n73", name: "T. Etienne", team: "JAX", position: "RB", projection: 11 },
  { id: "n74", name: "B. Irving", team: "TB", position: "RB", projection: 13 },
  { id: "n75", name: "J. Mason", team: "MIN", position: "RB", projection: 11 },
  { id: "n76", name: "I. Pacheco", team: "KC", position: "RB", projection: 12 },
  { id: "n77", name: "R. Dowdle", team: "CAR", position: "RB", projection: 11 },
  { id: "n78", name: "D. Swift", team: "CHI", position: "RB", projection: 11 },
  { id: "n79", name: "T. Spears", team: "TEN", position: "RB", projection: 10 },
  { id: "n80", name: "A. Ekeler", team: "WAS", position: "RB", projection: 11 },
  { id: "n81", name: "J. Williams", team: "DEN", position: "RB", projection: 12 },
  { id: "n82", name: "C. Brown", team: "CIN", position: "RB", projection: 12 },
  { id: "n83", name: "T. Allgeier", team: "ATL", position: "RB", projection: 9 },
  { id: "n84", name: "B. Robinson Jr.", team: "WAS", position: "RB", projection: 10 },
  { id: "n85", name: "K. Hunt", team: "KC", position: "RB", projection: 10 },
  { id: "n86", name: "A. Mattison", team: "MIA", position: "RB", projection: 9 },
  { id: "n87", name: "J. Dobbins", team: "LAC", position: "RB", projection: 11 },
  { id: "n88", name: "G. Edwards", team: "LAC", position: "RB", projection: 9 },
  { id: "n89", name: "R. Mostert", team: "LV", position: "RB", projection: 8 },
  { id: "n90", name: "Z. Moss", team: "CIN", position: "RB", projection: 9 },
  // WR
  { id: "n9", name: "T. Hill", team: "MIA", position: "WR", projection: 16 },
  { id: "n10", name: "J. Jefferson", team: "MIN", position: "WR", projection: 17 },
  { id: "n11", name: "C. Lamb", team: "DAL", position: "WR", projection: 15 },
  { id: "n12", name: "A. St. Brown", team: "DET", position: "WR", projection: 14 },
  { id: "n13", name: "G. Wilson", team: "NYJ", position: "WR", projection: 13 },
  { id: "n14", name: "D. Adams", team: "NYJ", position: "WR", projection: 13 },
  { id: "n23", name: "J. Chase", team: "CIN", position: "WR", projection: 16 },
  { id: "n26", name: "M. Evans", team: "TB", position: "WR", projection: 12 },
  { id: "n28", name: "J. Meyers", team: "LV", position: "WR", projection: 11 },
  { id: "n34", name: "N. Collins", team: "HOU", position: "WR", projection: 13 },
  { id: "n39", name: "Z. Flowers", team: "BAL", position: "WR", projection: 12 },
  { id: "n91", name: "C. Kupp", team: "SEA", position: "WR", projection: 12 },
  { id: "n92", name: "A. Brown", team: "PHI", position: "WR", projection: 14 },
  { id: "n93", name: "D. Smith", team: "PHI", position: "WR", projection: 12 },
  { id: "n94", name: "T. McLaurin", team: "WAS", position: "WR", projection: 13 },
  { id: "n95", name: "M. Nabers", team: "NYG", position: "WR", projection: 14 },
  { id: "n96", name: "B. Thomas Jr.", team: "JAX", position: "WR", projection: 13 },
  { id: "n97", name: "L. McConkey", team: "LAC", position: "WR", projection: 13 },
  { id: "n98", name: "T. Higgins", team: "CIN", position: "WR", projection: 13 },
  { id: "n99", name: "D. London", team: "ATL", position: "WR", projection: 13 },
  { id: "n100", name: "M. Pittman", team: "IND", position: "WR", projection: 11 },
  { id: "n101", name: "D. Moore", team: "CHI", position: "WR", projection: 12 },
  { id: "n102", name: "J. Waddle", team: "MIA", position: "WR", projection: 12 },
  { id: "n103", name: "C. Godwin", team: "TB", position: "WR", projection: 11 },
  { id: "n104", name: "A. Cooper", team: "BUF", position: "WR", projection: 10 },
  { id: "n105", name: "K. Allen", team: "CHI", position: "WR", projection: 11 },
  { id: "n106", name: "D. Metcalf", team: "PIT", position: "WR", projection: 12 },
  { id: "n107", name: "G. Pickens", team: "DAL", position: "WR", projection: 12 },
  { id: "n108", name: "J. Downs", team: "IND", position: "WR", projection: 10 },
  { id: "n109", name: "R. Rice", team: "KC", position: "WR", projection: 12 },
  { id: "n110", name: "X. Worthy", team: "KC", position: "WR", projection: 11 },
  { id: "n111", name: "D. Hopkins", team: "BAL", position: "WR", projection: 10 },
  { id: "n112", name: "R. Odunze", team: "CHI", position: "WR", projection: 11 },
  { id: "n113", name: "J. Reed", team: "GB", position: "WR", projection: 11 },
  { id: "n114", name: "C. Watson", team: "GB", position: "WR", projection: 10 },
  { id: "n115", name: "T. Lockett", team: "TEN", position: "WR", projection: 9 },
  { id: "n116", name: "J. Jennings", team: "SF", position: "WR", projection: 11 },
  { id: "n117", name: "B. Aiyuk", team: "SF", position: "WR", projection: 11 },
  { id: "n118", name: "D. Samuel", team: "WAS", position: "WR", projection: 11 },
  { id: "n119", name: "C. Sutton", team: "DEN", position: "WR", projection: 12 },
  { id: "n120", name: "J. Jeudy", team: "CLE", position: "WR", projection: 11 },
  { id: "n121", name: "A. Thielen", team: "CAR", position: "WR", projection: 10 },
  { id: "n122", name: "T. Franklin", team: "DEN", position: "WR", projection: 10 },
  { id: "n123", name: "M. Harrison Jr.", team: "ARI", position: "WR", projection: 12 },
  { id: "n124", name: "T. McMillan", team: "CAR", position: "WR", projection: 11 },
  { id: "n125", name: "E. Moore", team: "CLE", position: "WR", projection: 9 },
  { id: "n126", name: "W. Robinson", team: "NYG", position: "WR", projection: 10 },
  { id: "n127", name: "C. Kirk", team: "HOU", position: "WR", projection: 10 },
  { id: "n128", name: "J. Addison", team: "MIN", position: "WR", projection: 11 },
  { id: "n129", name: "K. Shakir", team: "BUF", position: "WR", projection: 11 },
  { id: "n130", name: "D. Douglas", team: "NE", position: "WR", projection: 10 },
  // TE
  { id: "n15", name: "T. Kelce", team: "KC", position: "TE", projection: 12 },
  { id: "n16", name: "M. Andrews", team: "BAL", position: "TE", projection: 10 },
  { id: "n17", name: "G. Kittle", team: "SF", position: "TE", projection: 11 },
  { id: "n27", name: "T. McBride", team: "ARI", position: "TE", projection: 11 },
  { id: "n36", name: "D. Knox", team: "BUF", position: "TE", projection: 9 },
  { id: "n131", name: "S. LaPorta", team: "DET", position: "TE", projection: 11 },
  { id: "n132", name: "B. Bowers", team: "LV", position: "TE", projection: 12 },
  { id: "n133", name: "D. Goedert", team: "PHI", position: "TE", projection: 9 },
  { id: "n134", name: "E. Engram", team: "DEN", position: "TE", projection: 9 },
  { id: "n135", name: "D. Njoku", team: "CLE", position: "TE", projection: 9 },
  { id: "n136", name: "J. Ferguson", team: "DAL", position: "TE", projection: 9 },
  { id: "n137", name: "C. Otton", team: "TB", position: "TE", projection: 8 },
  { id: "n138", name: "P. Freiermuth", team: "PIT", position: "TE", projection: 8 },
  { id: "n139", name: "T. Kraft", team: "GB", position: "TE", projection: 9 },
  { id: "n140", name: "C. Kmet", team: "CHI", position: "TE", projection: 8 },
  { id: "n141", name: "H. Henry", team: "NE", position: "TE", projection: 8 },
  { id: "n142", name: "M. Gesicki", team: "CIN", position: "TE", projection: 8 },
  { id: "n143", name: "I. Likely", team: "BAL", position: "TE", projection: 8 },
  { id: "n144", name: "J. Smith", team: "PIT", position: "TE", projection: 8 },
  { id: "n145", name: "N. Fant", team: "SEA", position: "TE", projection: 7 },
  { id: "n146", name: "T. Conklin", team: "LAC", position: "TE", projection: 7 },
  { id: "n147", name: "A. Hooper", team: "NE", position: "TE", projection: 7 },
  { id: "n148", name: "W. Dissly", team: "LAC", position: "TE", projection: 7 },
  { id: "n149", name: "C. Okonkwo", team: "TEN", position: "TE", projection: 7 },
  { id: "n150", name: "J. Johnson", team: "NO", position: "TE", projection: 8 },
  // K
  { id: "n18", name: "J. Tucker", team: "BAL", position: "K", projection: 9 },
  { id: "n19", name: "H. Butker", team: "KC", position: "K", projection: 8 },
  { id: "n30", name: "Y. Koo", team: "ATL", position: "K", projection: 8 },
  { id: "n38", name: "C. Boswell", team: "PIT", position: "K", projection: 8 },
  { id: "n151", name: "B. Aubrey", team: "DAL", position: "K", projection: 9 },
  { id: "n152", name: "J. Bates", team: "DET", position: "K", projection: 8 },
  { id: "n153", name: "T. Bass", team: "BUF", position: "K", projection: 8 },
  { id: "n154", name: "C. McLaughlin", team: "TB", position: "K", projection: 8 },
  { id: "n155", name: "J. Elliott", team: "PHI", position: "K", projection: 8 },
  { id: "n156", name: "E. McPherson", team: "CIN", position: "K", projection: 8 },
  { id: "n157", name: "W. Lutz", team: "DEN", position: "K", projection: 7 },
  { id: "n158", name: "C. Dicker", team: "LAC", position: "K", projection: 8 },
  { id: "n159", name: "J. Myers", team: "SEA", position: "K", projection: 7 },
  { id: "n160", name: "G. Gano", team: "NYG", position: "K", projection: 7 },
  { id: "n161", name: "K. Fairbairn", team: "HOU", position: "K", projection: 8 },
  { id: "n162", name: "D. Carlson", team: "LV", position: "K", projection: 7 },
  { id: "n163", name: "M. Gay", team: "IND", position: "K", projection: 7 },
  { id: "n164", name: "C. Santos", team: "CHI", position: "K", projection: 7 },
  { id: "n165", name: "A. Seibert", team: "WAS", position: "K", projection: 7 },
  { id: "n166", name: "J. Moody", team: "SF", position: "K", projection: 7 },
  // DST
  { id: "n20", name: "49ers D/ST", team: "SF", position: "DST", projection: 8 },
  { id: "n21", name: "Ravens D/ST", team: "BAL", position: "DST", projection: 9 },
  { id: "n22", name: "Bills D/ST", team: "BUF", position: "DST", projection: 8 },
  { id: "n31", name: "Cowboys D/ST", team: "DAL", position: "DST", projection: 7 },
  { id: "n37", name: "Bears D/ST", team: "CHI", position: "DST", projection: 7 },
  { id: "n167", name: "Eagles D/ST", team: "PHI", position: "DST", projection: 8 },
  { id: "n168", name: "Vikings D/ST", team: "MIN", position: "DST", projection: 8 },
  { id: "n169", name: "Chiefs D/ST", team: "KC", position: "DST", projection: 7 },
  { id: "n170", name: "Steelers D/ST", team: "PIT", position: "DST", projection: 8 },
  { id: "n171", name: "Broncos D/ST", team: "DEN", position: "DST", projection: 8 },
  { id: "n172", name: "Packers D/ST", team: "GB", position: "DST", projection: 7 },
  { id: "n173", name: "Texans D/ST", team: "HOU", position: "DST", projection: 8 },
  { id: "n174", name: "Seahawks D/ST", team: "SEA", position: "DST", projection: 7 },
  { id: "n175", name: "Lions D/ST", team: "DET", position: "DST", projection: 7 },
  { id: "n176", name: "Jets D/ST", team: "NYJ", position: "DST", projection: 7 },
  { id: "n177", name: "Dolphins D/ST", team: "MIA", position: "DST", projection: 6 },
  { id: "n178", name: "Commanders D/ST", team: "WAS", position: "DST", projection: 7 },
  { id: "n179", name: "Browns D/ST", team: "CLE", position: "DST", projection: 7 },
  { id: "n180", name: "Chargers D/ST", team: "LAC", position: "DST", projection: 7 },
  { id: "n181", name: "Rams D/ST", team: "LAR", position: "DST", projection: 7 },
  // Flex depth
  { id: "n182", name: "J. Chase Brown", team: "CIN", position: "RB", projection: 12 },
  { id: "n183", name: "T. Bigsby", team: "JAX", position: "RB", projection: 9 },
  { id: "n184", name: "A. Gibson", team: "NE", position: "RB", projection: 8 },
  { id: "n185", name: "K. Mitchell", team: "BAL", position: "RB", projection: 8 },
  { id: "n186", name: "R. Bateman", team: "BAL", position: "WR", projection: 10 },
  { id: "n187", name: "J. Palmer", team: "BUF", position: "WR", projection: 9 },
  { id: "n188", name: "Q. Johnston", team: "LAC", position: "WR", projection: 10 },
  { id: "n189", name: "D. Vele", team: "DEN", position: "WR", projection: 9 },
  { id: "n190", name: "M. Mims", team: "DEN", position: "WR", projection: 9 },
  { id: "n191", name: "C. Tillman", team: "CLE", position: "WR", projection: 9 },
  { id: "n192", name: "J. Tolbert", team: "DAL", position: "WR", projection: 8 },
  { id: "n193", name: "A. Pierce", team: "IND", position: "WR", projection: 9 },
  { id: "n194", name: "T. Boyd", team: "TEN", position: "WR", projection: 8 },
  { id: "n195", name: "N. Gray", team: "KC", position: "TE", projection: 7 },
  { id: "n196", name: "D. Schultz", team: "HOU", position: "TE", projection: 8 },
  { id: "n197", name: "M. Mayer", team: "LV", position: "TE", projection: 7 },
  { id: "n198", name: "C. Okorafor", team: "PIT", position: "TE", projection: 6 },
  { id: "n199", name: "S. Diggs", team: "NE", position: "WR", projection: 11 },
  { id: "n200", name: "C. Olave", team: "NO", position: "WR", projection: 11 },
];

/**
 * Fantasy-relevant CFB pool (demo, not a live feed).
 * ~200 named players so 10 × 12-slot rosters leave a deep free-agent board.
 */
const CFB_PLAYERS: Omit<Player, "sport">[] = [
  // QB
  { id: "c1", name: "C. Ward", team: "MIA", position: "QB", projection: 24 },
  { id: "c2", name: "D. Gabriel", team: "ORE", position: "QB", projection: 22 },
  { id: "c3", name: "C. Beck", team: "UGA", position: "QB", projection: 20 },
  { id: "c21", name: "J. Milroe", team: "ALA", position: "QB", projection: 21 },
  { id: "c28", name: "C. Ewers", team: "TEX", position: "QB", projection: 19 },
  { id: "c37", name: "K. Klubnik", team: "CLEM", position: "QB", projection: 18 },
  { id: "c41", name: "D. Allar", team: "PSU", position: "QB", projection: 18 },
  { id: "c42", name: "W. Howard", team: "OSU", position: "QB", projection: 19 },
  { id: "c43", name: "C. Raiola", team: "NEB", position: "QB", projection: 17 },
  { id: "c44", name: "N. Fifita", team: "ARI", position: "QB", projection: 17 },
  { id: "c45", name: "D. Leonard", team: "ND", position: "QB", projection: 18 },
  { id: "c46", name: "G. Nordman", team: "ISU", position: "QB", projection: 16 },
  { id: "c47", name: "M. Van Buren", team: "LSU", position: "QB", projection: 18 },
  { id: "c48", name: "J. Dart", team: "MISS", position: "QB", projection: 19 },
  { id: "c49", name: "A. Manning", team: "TEX", position: "QB", projection: 16 },
  { id: "c50", name: "G. Jennings", team: "TENN", position: "QB", projection: 17 },
  { id: "c51", name: "B. Cook", team: "MO", position: "QB", projection: 16 },
  { id: "c52", name: "J. Shrout", team: "UGA", position: "QB", projection: 14 },
  { id: "c53", name: "R. Ashford", team: "ORE", position: "QB", projection: 15 },
  { id: "c54", name: "T. Castellanos", team: "FSU", position: "QB", projection: 17 },
  { id: "c55", name: "D. Raiola", team: "NEB", position: "QB", projection: 16 },
  { id: "c56", name: "C. Warner", team: "USC", position: "QB", projection: 17 },
  { id: "c57", name: "M. Murphy", team: "BC", position: "QB", projection: 16 },
  { id: "c58", name: "G. Nussmeier", team: "LSU", position: "QB", projection: 18 },
  { id: "c59", name: "J. Conover", team: "TEX", position: "QB", projection: 14 },
  { id: "c60", name: "S. Sanders", team: "COL", position: "QB", projection: 18 },
  // RB
  { id: "c4", name: "A. Jeanty", team: "BSU", position: "RB", projection: 22 },
  { id: "c5", name: "O. Hampton", team: "UNC", position: "RB", projection: 18 },
  { id: "c6", name: "Q. Judkins", team: "OSU", position: "RB", projection: 17 },
  { id: "c7", name: "T. Henderson", team: "OSU", position: "RB", projection: 16 },
  { id: "c22", name: "K. Monangai", team: "RUT", position: "RB", projection: 14 },
  { id: "c27", name: "R. Davis", team: "UGA", position: "RB", projection: 15 },
  { id: "c32", name: "D. Sampson", team: "UNC", position: "RB", projection: 13 },
  { id: "c34", name: "T. Edwards", team: "MICH", position: "RB", projection: 14 },
  { id: "c61", name: "N. Singleton", team: "PSU", position: "RB", projection: 15 },
  { id: "c62", name: "K. Allen", team: "PSU", position: "RB", projection: 14 },
  { id: "c63", name: "J. Miller", team: "OSU", position: "RB", projection: 13 },
  { id: "c64", name: "D. Dowdell", team: "ORE", position: "RB", projection: 14 },
  { id: "c65", name: "J. James", team: "ORE", position: "RB", projection: 13 },
  { id: "c66", name: "J. Saylors", team: "CLEM", position: "RB", projection: 13 },
  { id: "c67", name: "P. Mafah", team: "CLEM", position: "RB", projection: 14 },
  { id: "c68", name: "J. Haynes", team: "MISS", position: "RB", projection: 14 },
  { id: "c69", name: "K. Mullings", team: "MICH", position: "RB", projection: 13 },
  { id: "c70", name: "D. Martinez", team: "ORE", position: "RB", projection: 12 },
  { id: "c71", name: "C. Baxter", team: "TEX", position: "RB", projection: 13 },
  { id: "c72", name: "J. Blue", team: "TEX", position: "RB", projection: 12 },
  { id: "c73", name: "R. Johnson", team: "TEX", position: "RB", projection: 11 },
  { id: "c74", name: "J. Croskey-Merritt", team: "ARIZ", position: "RB", projection: 14 },
  { id: "c75", name: "D. Giddens", team: "KSU", position: "RB", projection: 13 },
  { id: "c76", name: "D. Neal", team: "KU", position: "RB", projection: 13 },
  { id: "c77", name: "W. Marks", team: "USC", position: "RB", projection: 13 },
  { id: "c78", name: "O. Delp", team: "UGA", position: "RB", projection: 11 },
  { id: "c79", name: "N. Frazier", team: "UGA", position: "RB", projection: 12 },
  { id: "c80", name: "T. Etienne", team: "UGA", position: "RB", projection: 12 },
  { id: "c81", name: "J. Hunter", team: "AUB", position: "RB", projection: 12 },
  { id: "c82", name: "K. Johnson", team: "MIA", position: "RB", projection: 14 },
  { id: "c83", name: "M. Fletcher", team: "MIA", position: "RB", projection: 12 },
  { id: "c84", name: "J. Croskey", team: "ND", position: "RB", projection: 12 },
  { id: "c85", name: "J. Love", team: "ND", position: "RB", projection: 13 },
  { id: "c86", name: "D. Edwards", team: "MICH", position: "RB", projection: 12 },
  { id: "c87", name: "B. Corum", team: "MICH", position: "RB", projection: 11 },
  { id: "c88", name: "C. Judkins", team: "OSU", position: "RB", projection: 12 },
  { id: "c89", name: "T. Etienne Jr.", team: "UGA", position: "RB", projection: 11 },
  { id: "c90", name: "I. Bond", team: "TEX", position: "RB", projection: 11 },
  // WR
  { id: "c8", name: "T. Hunter", team: "COL", position: "WR", projection: 18 },
  { id: "c9", name: "E. Smith", team: "OSU", position: "WR", projection: 16 },
  { id: "c10", name: "L. Burden", team: "MIZ", position: "WR", projection: 15 },
  { id: "c11", name: "X. Worthy*", team: "TEX", position: "WR", projection: 14 },
  { id: "c12", name: "B. Lovett", team: "UGA", position: "WR", projection: 13 },
  { id: "c23", name: "E. Badger", team: "FLA", position: "WR", projection: 13 },
  { id: "c29", name: "M. Harrison Jr*", team: "OSU", position: "WR", projection: 15 },
  { id: "c31", name: "J. Arnold", team: "TEX", position: "WR", projection: 12 },
  { id: "c35", name: "B. Coleman", team: "BAY", position: "WR", projection: 12 },
  { id: "c38", name: "C. Hilton", team: "CLEM", position: "WR", projection: 12 },
  { id: "c91", name: "J. Smith", team: "OSU", position: "WR", projection: 15 },
  { id: "c92", name: "E. Egbuka", team: "OSU", position: "WR", projection: 14 },
  { id: "c93", name: "C. Tate", team: "OSU", position: "WR", projection: 12 },
  { id: "c94", name: "T. Harris", team: "OLE", position: "WR", projection: 14 },
  { id: "c95", name: "T. Washington", team: "USC", position: "WR", projection: 13 },
  { id: "c96", name: "Z. Branch", team: "USC", position: "WR", projection: 13 },
  { id: "c97", name: "M. Lemon", team: "USC", position: "WR", projection: 12 },
  { id: "c98", name: "R. Williams", team: "TEX", position: "WR", projection: 13 },
  { id: "c99", name: "A. Niblack", team: "TEX", position: "WR", projection: 11 },
  { id: "c100", name: "D. Golden", team: "TEX", position: "WR", projection: 12 },
  { id: "c101", name: "L. McConkey*", team: "UGA", position: "WR", projection: 12 },
  { id: "c102", name: "A. Smith", team: "UGA", position: "WR", projection: 12 },
  { id: "c103", name: "D. Bell", team: "UGA", position: "WR", projection: 11 },
  { id: "c104", name: "T. Wallace", team: "ORE", position: "WR", projection: 13 },
  { id: "c105", name: "T. Johnson", team: "ORE", position: "WR", projection: 12 },
  { id: "c106", name: "J. Lowe", team: "ORE", position: "WR", projection: 11 },
  { id: "c107", name: "X. Restrepo", team: "MIA", position: "WR", projection: 13 },
  { id: "c108", name: "J. George", team: "MIA", position: "WR", projection: 12 },
  { id: "c109", name: "C. Young", team: "MIA", position: "WR", projection: 11 },
  { id: "c110", name: "J. Simmons", team: "TENN", position: "WR", projection: 13 },
  { id: "c111", name: "B. White", team: "TENN", position: "WR", projection: 12 },
  { id: "c112", name: "S. White", team: "PSU", position: "WR", projection: 12 },
  { id: "c113", name: "O. Evans", team: "PSU", position: "WR", projection: 11 },
  { id: "c114", name: "H. Wallace", team: "ALA", position: "WR", projection: 12 },
  { id: "c115", name: "R. Williams", team: "ALA", position: "WR", projection: 12 },
  { id: "c116", name: "C. Dippre", team: "ALA", position: "WR", projection: 10 },
  { id: "c117", name: "J. Hunter", team: "ND", position: "WR", projection: 12 },
  { id: "c118", name: "B. Faison", team: "ND", position: "WR", projection: 11 },
  { id: "c119", name: "K. Mitchell", team: "ND", position: "WR", projection: 11 },
  { id: "c120", name: "T. Livingston", team: "CLEM", position: "WR", projection: 11 },
  { id: "c121", name: "A. Williams", team: "CLEM", position: "WR", projection: 11 },
  { id: "c122", name: "J. Horn", team: "COL", position: "WR", projection: 12 },
  { id: "c123", name: "W. Sheppard", team: "COL", position: "WR", projection: 12 },
  { id: "c124", name: "L. Wester", team: "COL", position: "WR", projection: 11 },
  { id: "c125", name: "J. McClellan", team: "MICH", position: "WR", projection: 11 },
  { id: "c126", name: "S. Morgan", team: "MICH", position: "WR", projection: 10 },
  { id: "c127", name: "T. Morris", team: "MICH", position: "WR", projection: 10 },
  { id: "c128", name: "E. Badger II", team: "FLA", position: "WR", projection: 12 },
  { id: "c129", name: "C. Pearsall*", team: "FSU", position: "WR", projection: 11 },
  { id: "c130", name: "K. Coleman", team: "FSU", position: "WR", projection: 11 },
  // TE
  { id: "c13", name: "C. Loveland", team: "MICH", position: "TE", projection: 12 },
  { id: "c14", name: "H. Taylor", team: "ND", position: "TE", projection: 10 },
  { id: "c24", name: "B. Frazier", team: "FSU", position: "TE", projection: 9 },
  { id: "c131", name: "T. Warren", team: "PSU", position: "TE", projection: 12 },
  { id: "c132", name: "B. Strange", team: "PSU", position: "TE", projection: 9 },
  { id: "c133", name: "G. Free", team: "OSU", position: "TE", projection: 9 },
  { id: "c134", name: "J. Ballard", team: "OSU", position: "TE", projection: 8 },
  { id: "c135", name: "O. Delp", team: "UGA", position: "TE", projection: 10 },
  { id: "c136", name: "L. Luckie", team: "UGA", position: "TE", projection: 9 },
  { id: "c137", name: "T. Ferguson", team: "ORE", position: "TE", projection: 10 },
  { id: "c138", name: "K. Herbert", team: "ORE", position: "TE", projection: 8 },
  { id: "c139", name: "J. Stover", team: "MIA", position: "TE", projection: 9 },
  { id: "c140", name: "E. Arroyo", team: "MIA", position: "TE", projection: 9 },
  { id: "c141", name: "B. Yurosek", team: "UGA", position: "TE", projection: 8 },
  { id: "c142", name: "C. Helm", team: "TEX", position: "TE", projection: 10 },
  { id: "c143", name: "G. Helm", team: "TEX", position: "TE", projection: 9 },
  { id: "c144", name: "J. Sanders", team: "TEX", position: "TE", projection: 9 },
  { id: "c145", name: "M. Klubnik", team: "CLEM", position: "TE", projection: 8 },
  { id: "c146", name: "J. Briningstool", team: "CLEM", position: "TE", projection: 10 },
  { id: "c147", name: "H. Hansen", team: "OU", position: "TE", projection: 9 },
  { id: "c148", name: "B. Sinnott*", team: "KSU", position: "TE", projection: 9 },
  { id: "c149", name: "C. Stover*", team: "OSU", position: "TE", projection: 8 },
  { id: "c150", name: "M. Mayer*", team: "ND", position: "TE", projection: 10 },
  // K
  { id: "c15", name: "UGA K", team: "UGA", position: "K", projection: 9 },
  { id: "c16", name: "OSU K", team: "OSU", position: "K", projection: 8 },
  { id: "c25", name: "Miami K", team: "MIA", position: "K", projection: 8 },
  { id: "c33", name: "Penn St K", team: "PSU", position: "K", projection: 8 },
  { id: "c40", name: "Alabama K", team: "ALA", position: "K", projection: 8 },
  { id: "c151", name: "Oregon K", team: "ORE", position: "K", projection: 8 },
  { id: "c152", name: "Texas K", team: "TEX", position: "K", projection: 8 },
  { id: "c153", name: "Clemson K", team: "CLEM", position: "K", projection: 7 },
  { id: "c154", name: "Michigan K", team: "MICH", position: "K", projection: 8 },
  { id: "c155", name: "Notre Dame K", team: "ND", position: "K", projection: 8 },
  { id: "c156", name: "LSU K", team: "LSU", position: "K", projection: 8 },
  { id: "c157", name: "Tennessee K", team: "TENN", position: "K", projection: 7 },
  { id: "c158", name: "Ole Miss K", team: "MISS", position: "K", projection: 7 },
  { id: "c159", name: "Florida K", team: "FLA", position: "K", projection: 7 },
  { id: "c160", name: "FSU K", team: "FSU", position: "K", projection: 7 },
  { id: "c161", name: "USC K", team: "USC", position: "K", projection: 7 },
  { id: "c162", name: "Colorado K", team: "COL", position: "K", projection: 7 },
  { id: "c163", name: "Boise St K", team: "BSU", position: "K", projection: 8 },
  { id: "c164", name: "Oklahoma K", team: "OU", position: "K", projection: 7 },
  { id: "c165", name: "Kansas St K", team: "KSU", position: "K", projection: 7 },
  // DST
  { id: "c17", name: "Georgia D", team: "UGA", position: "DST", projection: 10 },
  { id: "c18", name: "Ohio St D", team: "OSU", position: "DST", projection: 9 },
  { id: "c19", name: "Oregon D", team: "ORE", position: "DST", projection: 8 },
  { id: "c20", name: "Alabama D", team: "ALA", position: "DST", projection: 9 },
  { id: "c26", name: "Texas D", team: "TEX", position: "DST", projection: 8 },
  { id: "c30", name: "Notre Dame D", team: "ND", position: "DST", projection: 8 },
  { id: "c36", name: "Penn St D", team: "PSU", position: "DST", projection: 8 },
  { id: "c39", name: "Michigan D", team: "MICH", position: "DST", projection: 8 },
  { id: "c166", name: "Clemson D", team: "CLEM", position: "DST", projection: 8 },
  { id: "c167", name: "Miami D", team: "MIA", position: "DST", projection: 8 },
  { id: "c168", name: "LSU D", team: "LSU", position: "DST", projection: 8 },
  { id: "c169", name: "Tennessee D", team: "TENN", position: "DST", projection: 8 },
  { id: "c170", name: "Ole Miss D", team: "MISS", position: "DST", projection: 7 },
  { id: "c171", name: "Florida D", team: "FLA", position: "DST", projection: 7 },
  { id: "c172", name: "FSU D", team: "FSU", position: "DST", projection: 7 },
  { id: "c173", name: "USC D", team: "USC", position: "DST", projection: 7 },
  { id: "c174", name: "Colorado D", team: "COL", position: "DST", projection: 7 },
  { id: "c175", name: "Boise St D", team: "BSU", position: "DST", projection: 8 },
  { id: "c176", name: "Oklahoma D", team: "OU", position: "DST", projection: 7 },
  { id: "c177", name: "Iowa D", team: "IOWA", position: "DST", projection: 9 },
  // Depth / flex
  { id: "c178", name: "J. Bond", team: "TEX", position: "WR", projection: 11 },
  { id: "c179", name: "D. Moore", team: "TEX", position: "WR", projection: 10 },
  { id: "c180", name: "K. Jackson", team: "OSU", position: "WR", projection: 10 },
  { id: "c181", name: "B. Inniss", team: "OSU", position: "WR", projection: 10 },
  { id: "c182", name: "C. Delp", team: "UGA", position: "WR", projection: 10 },
  { id: "c183", name: "M. Rosemy-Jacksaint*", team: "UGA", position: "WR", projection: 9 },
  { id: "c184", name: "T. Franklin", team: "ORE", position: "WR", projection: 11 },
  { id: "c185", name: "J. McClellan II", team: "MICH", position: "RB", projection: 10 },
  { id: "c186", name: "D. Edwards Jr.", team: "MICH", position: "RB", projection: 10 },
  { id: "c187", name: "A. Estime*", team: "ND", position: "RB", projection: 10 },
  { id: "c188", name: "J. Love II", team: "ND", position: "RB", projection: 10 },
  { id: "c189", name: "C. Judkins II", team: "OSU", position: "RB", projection: 10 },
  { id: "c190", name: "S. Sanders Jr.", team: "COL", position: "QB", projection: 15 },
  { id: "c191", name: "W. Sheppard II", team: "COL", position: "WR", projection: 11 },
  { id: "c192", name: "T. Hunter Jr.", team: "COL", position: "WR", projection: 14 },
  { id: "c193", name: "K. Klubnik Jr.", team: "CLEM", position: "QB", projection: 15 },
  { id: "c194", name: "A. Williams Jr.", team: "CLEM", position: "WR", projection: 10 },
  { id: "c195", name: "P. Mafah Jr.", team: "CLEM", position: "RB", projection: 12 },
  { id: "c196", name: "J. Milroe Jr.", team: "ALA", position: "QB", projection: 16 },
  { id: "c197", name: "R. Williams Jr.", team: "ALA", position: "WR", projection: 11 },
  { id: "c198", name: "J. Croskey-Merritt II", team: "ARIZ", position: "RB", projection: 12 },
  { id: "c199", name: "G. Nussmeier Jr.", team: "LSU", position: "QB", projection: 15 },
  { id: "c200", name: "K. Johnson Jr.", team: "MIA", position: "RB", projection: 12 },
];

/**
 * Fantasy-relevant MLB pool (demo, not a live feed).
 * ~200 named players so 10 × 13-slot rosters leave a real free-agent board —
 * not every active MLB roster (750+), same as Yahoo/ESPN deep leagues.
 */
const MLB_PLAYERS: Omit<Player, "sport">[] = [
  // Superstars / UTIL-eligible bats
  { id: "m1", name: "S. Ohtani", team: "LAD", position: "UTIL", projection: 28 },
  { id: "m2", name: "A. Judge", team: "NYY", position: "OF", projection: 24 },
  { id: "m3", name: "B. Witt Jr.", team: "KC", position: "SS", projection: 22 },
  { id: "m4", name: "G. Henderson", team: "BAL", position: "SS", projection: 20 },
  { id: "m5", name: "M. Betts", team: "LAD", position: "OF", projection: 19 },
  { id: "m6", name: "F. Freeman", team: "LAD", position: "1B", projection: 18 },
  { id: "m7", name: "J. Soto", team: "NYM", position: "OF", projection: 21 },
  { id: "m8", name: "W. Contreras", team: "STL", position: "C", projection: 14 },
  { id: "m9", name: "A. Rutschman", team: "BAL", position: "C", projection: 13 },
  { id: "m10", name: "V. Guerrero Jr.", team: "TOR", position: "1B", projection: 18 },
  { id: "m11", name: "M. Semien", team: "TEX", position: "2B", projection: 16 },
  { id: "m12", name: "J. Altuve", team: "HOU", position: "2B", projection: 15 },
  { id: "m13", name: "R. Devers", team: "BOS", position: "3B", projection: 17 },
  { id: "m14", name: "J. Ramirez", team: "CLE", position: "3B", projection: 18 },
  { id: "m15", name: "T. Turner", team: "PHI", position: "SS", projection: 16 },
  { id: "m16", name: "Y. Alvarez", team: "HOU", position: "OF", projection: 19 },
  { id: "m17", name: "R. Acuna Jr.", team: "ATL", position: "OF", projection: 20 },
  { id: "m18", name: "G. Cole", team: "NYY", position: "P", projection: 22 },
  { id: "m19", name: "Z. Wheeler", team: "PHI", position: "P", projection: 21 },
  { id: "m20", name: "T. Skubal", team: "DET", position: "P", projection: 20 },
  { id: "m21", name: "C. Sanchez", team: "PHI", position: "P", projection: 18 },
  { id: "m22", name: "E. Diaz", team: "NYM", position: "P", projection: 12 },
  { id: "m23", name: "J. Hader", team: "HOU", position: "P", projection: 11 },
  { id: "m24", name: "C. Seager", team: "TEX", position: "SS", projection: 17 },
  { id: "m25", name: "P. Alonso", team: "NYM", position: "1B", projection: 16 },
  { id: "m26", name: "K. Marte", team: "ARI", position: "2B", projection: 16 },
  { id: "m27", name: "A. Bregman", team: "BOS", position: "3B", projection: 15 },
  { id: "m28", name: "W. Smith", team: "LAD", position: "C", projection: 13 },
  { id: "m29", name: "C. Raleigh", team: "SEA", position: "C", projection: 14 },
  { id: "m30", name: "L. Gilbert", team: "SEA", position: "P", projection: 17 },
  { id: "m31", name: "F. Valdez", team: "HOU", position: "P", projection: 16 },
  { id: "m32", name: "B. Harper", team: "PHI", position: "1B", projection: 17 },
  { id: "m33", name: "M. Trout", team: "LAA", position: "OF", projection: 15 },
  { id: "m34", name: "E. De La Cruz", team: "CIN", position: "SS", projection: 18 },
  { id: "m35", name: "J. Rodriguez", team: "SEA", position: "OF", projection: 17 },
  { id: "m36", name: "C. Burnes", team: "ARI", position: "P", projection: 18 },
  { id: "m37", name: "T. Glasnow", team: "LAD", position: "P", projection: 17 },
  { id: "m38", name: "G. Torres", team: "DET", position: "2B", projection: 14 },
  { id: "m39", name: "N. Arenado", team: "STL", position: "3B", projection: 13 },
  { id: "m40", name: "R. Helsley", team: "STL", position: "P", projection: 11 },
  // Catchers
  { id: "m41", name: "S. Perez", team: "KC", position: "C", projection: 12 },
  { id: "m42", name: "J. Realmuto", team: "PHI", position: "C", projection: 12 },
  { id: "m43", name: "Y. Diaz", team: "TB", position: "C", projection: 11 },
  { id: "m44", name: "T. Stephenson", team: "CIN", position: "C", projection: 10 },
  { id: "m45", name: "K. Higashioka", team: "TEX", position: "C", projection: 9 },
  { id: "m46", name: "D. Fry", team: "CLE", position: "C", projection: 10 },
  { id: "m47", name: "L. O'Hoppe", team: "LAA", position: "C", projection: 11 },
  { id: "m48", name: "F. Alvarez", team: "NYM", position: "C", projection: 12 },
  { id: "m49", name: "G. Moreno", team: "ARI", position: "C", projection: 10 },
  { id: "m50", name: "H. Goodman", team: "COL", position: "C", projection: 10 },
  // First base
  { id: "m51", name: "M. Olson", team: "ATL", position: "1B", projection: 16 },
  { id: "m52", name: "C. Walker", team: "HOU", position: "1B", projection: 15 },
  { id: "m53", name: "J. Naylor", team: "SEA", position: "1B", projection: 14 },
  { id: "m54", name: "C. Santana", team: "CLE", position: "1B", projection: 12 },
  { id: "m55", name: "R. Mountcastle", team: "BAL", position: "1B", projection: 13 },
  { id: "m56", name: "Y. Diaz", team: "HOU", position: "1B", projection: 13 },
  { id: "m57", name: "J. Aranda", team: "TB", position: "1B", projection: 12 },
  { id: "m58", name: "N. Lowe", team: "WAS", position: "1B", projection: 12 },
  { id: "m59", name: "A. Rizzo", team: "NYY", position: "1B", projection: 11 },
  { id: "m60", name: "P. Goldschmidt", team: "NYY", position: "1B", projection: 12 },
  { id: "m61", name: "T. Casas", team: "BOS", position: "1B", projection: 13 },
  { id: "m62", name: "V. Pasquantino", team: "KC", position: "1B", projection: 14 },
  // Second base
  { id: "m63", name: "O. Albies", team: "ATL", position: "2B", projection: 15 },
  { id: "m64", name: "J. McNeil", team: "NYM", position: "2B", projection: 11 },
  { id: "m65", name: "B. Stott", team: "PHI", position: "2B", projection: 13 },
  { id: "m66", name: "A. Gimenez", team: "TOR", position: "2B", projection: 12 },
  { id: "m67", name: "N. Hoerner", team: "CHC", position: "2B", projection: 13 },
  { id: "m68", name: "B. Lowe", team: "TB", position: "2B", projection: 13 },
  { id: "m69", name: "L. Arraez", team: "SD", position: "2B", projection: 12 },
  { id: "m70", name: "J. Cronenworth", team: "SD", position: "2B", projection: 12 },
  { id: "m71", name: "Z. Gelof", team: "ATH", position: "2B", projection: 12 },
  { id: "m72", name: "K. Newman", team: "LAA", position: "2B", projection: 9 },
  { id: "m73", name: "B. Donovan", team: "STL", position: "2B", projection: 12 },
  { id: "m74", name: "T. Edman", team: "LAD", position: "2B", projection: 12 },
  // Third base
  { id: "m75", name: "M. Machado", team: "SD", position: "3B", projection: 16 },
  { id: "m76", name: "A. Riley", team: "ATL", position: "3B", projection: 16 },
  { id: "m77", name: "J. Jung", team: "TEX", position: "3B", projection: 13 },
  { id: "m78", name: "I. Paredes", team: "HOU", position: "3B", projection: 13 },
  { id: "m79", name: "R. McMahon", team: "NYY", position: "3B", projection: 12 },
  { id: "m80", name: "E. Suarez", team: "ARI", position: "3B", projection: 14 },
  { id: "m81", name: "M. Garcia", team: "KC", position: "3B", projection: 13 },
  { id: "m82", name: "C. Morel", team: "TB", position: "3B", projection: 12 },
  { id: "m83", name: "J. Candelario", team: "CIN", position: "3B", projection: 11 },
  { id: "m84", name: "A. Bohm", team: "PHI", position: "3B", projection: 13 },
  { id: "m85", name: "M. Chapman", team: "SF", position: "3B", projection: 13 },
  { id: "m86", name: "J. Caballero", team: "TB", position: "3B", projection: 10 },
  // Shortstop
  { id: "m87", name: "F. Lindor", team: "NYM", position: "SS", projection: 17 },
  { id: "m88", name: "C. Abrams", team: "WAS", position: "SS", projection: 15 },
  { id: "m89", name: "B. Bichette", team: "TOR", position: "SS", projection: 15 },
  { id: "m90", name: "X. Bogaerts", team: "SD", position: "SS", projection: 13 },
  { id: "m91", name: "D. Swanson", team: "CHC", position: "SS", projection: 13 },
  { id: "m92", name: "W. Adames", team: "SF", position: "SS", projection: 14 },
  { id: "m93", name: "O. Cruz", team: "PIT", position: "SS", projection: 14 },
  { id: "m94", name: "G. Perdomo", team: "ARI", position: "SS", projection: 12 },
  { id: "m95", name: "J. Pena", team: "HOU", position: "SS", projection: 13 },
  { id: "m96", name: "A. Volpe", team: "NYY", position: "SS", projection: 13 },
  { id: "m97", name: "M. Neto", team: "LAA", position: "SS", projection: 12 },
  { id: "m98", name: "T. Story", team: "BOS", position: "SS", projection: 12 },
  { id: "m99", name: "J. Crawford", team: "SEA", position: "SS", projection: 12 },
  { id: "m100", name: "E. Tovar", team: "COL", position: "SS", projection: 12 },
  // Outfield
  { id: "m101", name: "K. Tucker", team: "CHC", position: "OF", projection: 18 },
  { id: "m102", name: "F. Tatis Jr.", team: "SD", position: "OF", projection: 19 },
  { id: "m103", name: "C. Carroll", team: "ARI", position: "OF", projection: 17 },
  { id: "m104", name: "J. Chourio", team: "MIL", position: "OF", projection: 16 },
  { id: "m105", name: "W. Langford", team: "TEX", position: "OF", projection: 15 },
  { id: "m106", name: "L. Robert Jr.", team: "CWS", position: "OF", projection: 14 },
  { id: "m107", name: "T. Hernandez", team: "LAD", position: "OF", projection: 15 },
  { id: "m108", name: "B. Reynolds", team: "PIT", position: "OF", projection: 14 },
  { id: "m109", name: "C. Yelich", team: "MIL", position: "OF", projection: 15 },
  { id: "m110", name: "S. Suzuki", team: "CHC", position: "OF", projection: 14 },
  { id: "m111", name: "I. Happ", team: "CHC", position: "OF", projection: 13 },
  { id: "m112", name: "R. Greene", team: "DET", position: "OF", projection: 15 },
  { id: "m113", name: "J. Duran", team: "BOS", position: "OF", projection: 15 },
  { id: "m114", name: "C. Mullins", team: "BAL", position: "OF", projection: 12 },
  { id: "m115", name: "A. Santander", team: "TOR", position: "OF", projection: 14 },
  { id: "m116", name: "B. Nimmo", team: "NYM", position: "OF", projection: 13 },
  { id: "m117", name: "S. Marte", team: "NYM", position: "OF", projection: 12 },
  { id: "m118", name: "G. Springer", team: "TOR", position: "OF", projection: 13 },
  { id: "m119", name: "M. Harris II", team: "ATL", position: "OF", projection: 14 },
  { id: "m120", name: "R. Arozarena", team: "SEA", position: "OF", projection: 13 },
  { id: "m121", name: "J. Merrill", team: "SD", position: "OF", projection: 15 },
  { id: "m122", name: "L. Butler", team: "ATH", position: "OF", projection: 14 },
  { id: "m123", name: "J. Wood", team: "WAS", position: "OF", projection: 14 },
  { id: "m124", name: "P. Crow-Armstrong", team: "CHC", position: "OF", projection: 13 },
  { id: "m125", name: "H. Ramos", team: "SF", position: "OF", projection: 13 },
  { id: "m126", name: "N. Castellanos", team: "PHI", position: "OF", projection: 12 },
  { id: "m127", name: "K. Schwarber", team: "PHI", position: "OF", projection: 15 },
  { id: "m128", name: "B. Doyle", team: "COL", position: "OF", projection: 12 },
  { id: "m129", name: "T. Pham", team: "PIT", position: "OF", projection: 10 },
  { id: "m130", name: "M. Conforto", team: "LAD", position: "OF", projection: 11 },
  // Starting pitchers
  { id: "m131", name: "P. Skenes", team: "PIT", position: "P", projection: 21 },
  { id: "m132", name: "G. Crochet", team: "BOS", position: "P", projection: 19 },
  { id: "m133", name: "T. Imanaga", team: "CHC", position: "P", projection: 17 },
  { id: "m134", name: "Y. Yamamoto", team: "LAD", position: "P", projection: 18 },
  { id: "m135", name: "B. Snell", team: "LAD", position: "P", projection: 17 },
  { id: "m136", name: "C. Sale", team: "ATL", position: "P", projection: 17 },
  { id: "m137", name: "M. Fried", team: "NYY", position: "P", projection: 17 },
  { id: "m138", name: "D. Cease", team: "SD", position: "P", projection: 16 },
  { id: "m139", name: "J. deGrom", team: "TEX", position: "P", projection: 16 },
  { id: "m140", name: "B. Miller", team: "LAD", position: "P", projection: 14 },
  { id: "m141", name: "R. Ray", team: "SF", position: "P", projection: 15 },
  { id: "m142", name: "K. Gausman", team: "TOR", position: "P", projection: 15 },
  { id: "m143", name: "J. Steele", team: "CHC", position: "P", projection: 14 },
  { id: "m144", name: "S. Alcantara", team: "MIA", position: "P", projection: 14 },
  { id: "m145", name: "B. Woo", team: "SEA", position: "P", projection: 14 },
  { id: "m146", name: "G. Kirby", team: "SEA", position: "P", projection: 16 },
  { id: "m147", name: "L. Castillo", team: "SEA", position: "P", projection: 15 },
  { id: "m148", name: "N. Eovaldi", team: "TEX", position: "P", projection: 14 },
  { id: "m149", name: "J. Berrios", team: "TOR", position: "P", projection: 13 },
  { id: "m150", name: "P. Lopez", team: "MIN", position: "P", projection: 15 },
  { id: "m151", name: "J. Ryan", team: "MIN", position: "P", projection: 14 },
  { id: "m152", name: "B. Ober", team: "MIN", position: "P", projection: 13 },
  { id: "m153", name: "S. Gray", team: "STL", position: "P", projection: 14 },
  { id: "m154", name: "S. Strider", team: "ATL", position: "P", projection: 16 },
  { id: "m155", name: "R. Lopez", team: "ATL", position: "P", projection: 13 },
  { id: "m156", name: "M. Kelly", team: "TEX", position: "P", projection: 13 },
  { id: "m157", name: "L. Severino", team: "ATH", position: "P", projection: 12 },
  { id: "m158", name: "H. Greene", team: "CIN", position: "P", projection: 14 },
  { id: "m159", name: "N. Lodolo", team: "CIN", position: "P", projection: 13 },
  { id: "m160", name: "A. Abbott", team: "CIN", position: "P", projection: 12 },
  { id: "m161", name: "J. Luzardo", team: "PHI", position: "P", projection: 14 },
  { id: "m162", name: "A. Nola", team: "PHI", position: "P", projection: 14 },
  { id: "m163", name: "T. Walker", team: "PHI", position: "P", projection: 11 },
  { id: "m164", name: "L. Webb", team: "SF", position: "P", projection: 15 },
  { id: "m165", name: "K. Harrison", team: "SF", position: "P", projection: 12 },
  { id: "m166", name: "J. Flaherty", team: "DET", position: "P", projection: 13 },
  { id: "m167", name: "R. Olson", team: "DET", position: "P", projection: 12 },
  { id: "m168", name: "C. Ragans", team: "KC", position: "P", projection: 16 },
  { id: "m169", name: "S. Lugo", team: "KC", position: "P", projection: 13 },
  { id: "m170", name: "M. Wacha", team: "KC", position: "P", projection: 12 },
  { id: "m171", name: "C. Rodon", team: "NYY", position: "P", projection: 14 },
  { id: "m172", name: "L. Gil", team: "NYY", position: "P", projection: 13 },
  { id: "m173", name: "B. Bello", team: "BOS", position: "P", projection: 13 },
  { id: "m174", name: "K. Crawford", team: "BOS", position: "P", projection: 13 },
  { id: "m175", name: "T. Houck", team: "BOS", position: "P", projection: 11 },
  // Relievers / high-leverage
  { id: "m176", name: "E. Clase", team: "CLE", position: "P", projection: 12 },
  { id: "m177", name: "J. Hoffman", team: "PHI", position: "P", projection: 11 },
  { id: "m178", name: "R. Iglesias", team: "ATL", position: "P", projection: 11 },
  { id: "m179", name: "A. Munoz", team: "SEA", position: "P", projection: 11 },
  { id: "m180", name: "C. Estevez", team: "KC", position: "P", projection: 10 },
  { id: "m181", name: "T. Scott", team: "LAD", position: "P", projection: 10 },
  { id: "m182", name: "D. Williams", team: "NYY", position: "P", projection: 11 },
  { id: "m183", name: "P. Fairbanks", team: "TB", position: "P", projection: 10 },
  { id: "m184", name: "J. Adam", team: "SD", position: "P", projection: 10 },
  { id: "m185", name: "R. Pressly", team: "CHC", position: "P", projection: 9 },
  // More depth bats / UTIL
  { id: "m186", name: "C. Bellinger", team: "NYY", position: "OF", projection: 14 },
  { id: "m187", name: "S. Langeliers", team: "ATH", position: "C", projection: 11 },
  { id: "m188", name: "B. Rooker", team: "ATH", position: "OF", projection: 15 },
  { id: "m189", name: "J. Burger", team: "TEX", position: "1B", projection: 13 },
  { id: "m190", name: "L. Campusano", team: "SD", position: "C", projection: 9 },
  { id: "m191", name: "M. Ozuna", team: "ATL", position: "UTIL", projection: 15 },
  { id: "m192", name: "S. Steer", team: "CIN", position: "UTIL", projection: 13 },
  { id: "m193", name: "J. India", team: "KC", position: "2B", projection: 12 },
  { id: "m194", name: "B. Turang", team: "MIL", position: "2B", projection: 12 },
  { id: "m195", name: "W. Contreras", team: "MIL", position: "C", projection: 13 },
  { id: "m196", name: "G. Mitchell", team: "MIL", position: "OF", projection: 11 },
  { id: "m197", name: "H. Kim", team: "TB", position: "SS", projection: 11 },
  { id: "m198", name: "J. Noel", team: "CLE", position: "OF", projection: 11 },
  { id: "m199", name: "C. Keith", team: "DET", position: "2B", projection: 11 },
  { id: "m200", name: "S. Torkelson", team: "DET", position: "1B", projection: 12 },
];

const SLOT_TEMPLATES: Record<SportId, string[]> = {
  nfl: ["QB", "RB", "RB", "WR", "WR", "TE", "FLEX", "K", "DST", "BN", "BN", "BN"],
  cfb: ["QB", "RB", "RB", "WR", "WR", "TE", "FLEX", "K", "DST", "BN", "BN", "BN"],
  mlb: ["P", "P", "C", "1B", "2B", "3B", "SS", "OF", "OF", "OF", "UTIL", "BN", "BN"],
};

function playersFor(sport: SportId): Player[] {
  const base =
    sport === "nfl" ? NFL_PLAYERS : sport === "cfb" ? CFB_PLAYERS : MLB_PLAYERS;
  const out: Player[] = base.map((p) => ({ ...p, sport }));
  // Demo injuries on a few stars
  if (out[3]) out[3] = { ...out[3]!, injury: "Q" };
  if (out[8]) out[8] = { ...out[8]!, injury: "O" };
  if (out[14]) out[14] = { ...out[14]!, injury: "Q" };
  // Pad only if named pool is short (NFL/CFB still thin; MLB is ~200 named).
  // 10 teams × roster slots + FA depth so drafts / free agents never run dry.
  const slotsNeeded = 10 * SLOT_TEMPLATES[sport].length + 40;
  let n = 0;
  const positions =
    sport === "mlb"
      ? ["P", "C", "1B", "2B", "3B", "SS", "OF", "UTIL"]
      : ["QB", "RB", "WR", "TE", "K", "DST"];
  while (out.length < slotsNeeded) {
    n += 1;
    const position = positions[n % positions.length]!;
    out.push({
      id: `${sport}-fill-${n}`,
      name: `Prospect ${n}`,
      team: "FA",
      position,
      sport,
      projection: 6 + (n % 8),
    });
  }
  return out;
}

function weekRecapsFor(sport: SportId, currentWeek: number): WeekBibleRecap[] {
  const stories = [
    {
      title: "David & Goliath week",
      story:
        "The underdog beacon still shines. This week’s matchups favor courage over size — just like David stepped up when others froze.",
    },
    {
      title: "Loaves & fishes lineup",
      story:
        "A little can go a long way. Managers who share encouragement (and smart flex plays) multiply joy across the fellowship hall.",
    },
    {
      title: "Storm on the sea",
      story:
        "Scores swing like waves. Keep eyes on the lighthouse — steady faith beats panic bench moves after kickoff.",
    },
    {
      title: "Running the race",
      story:
        "Paul’s race metaphor hits home: run with purpose. Start your best, sit the hurt, and cheer your neighbor’s team too.",
    },
  ];
  const recaps: WeekBibleRecap[] = [];
  for (let w = 1; w <= Math.min(currentWeek, 8); w++) {
    const s = stories[(w - 1) % stories.length]!;
    const v = VERSES[(w - 1) % VERSES.length]!;
    recaps.push({
      week: w,
      title: s.title,
      story: s.story,
      verseRef: v.ref,
      verseText: v.text,
    });
  }
  void sport;
  return recaps;
}

export function seedTrophies(): Trophy[] {
  return [
    {
      id: "cup-nfl-prev",
      sport: "nfl",
      title: "Lighthouse Cup",
      emoji: "🏆",
      teamId: null,
      seasonLabel: "2025 NFL",
      blurb: "Last year's hardware — new chase starts Sep 10, 2026.",
    },
    {
      id: "cup-nfl-2026-open",
      sport: "nfl",
      title: "2026 Lighthouse Cup",
      emoji: "🏈",
      teamId: null,
      seasonLabel: "2026 NFL",
      blurb: "Draft Aug 30 after service · Week 1 kickoff Sep 10.",
    },
    {
      id: "spirit-cfb",
      sport: "cfb",
      title: "Spirit of the Beacon",
      emoji: "✨",
      teamId: null,
      seasonLabel: "Always",
      blurb: "Voted most encouraging manager in chat.",
    },
    {
      id: "cup-mlb-prev",
      sport: "mlb",
      title: "Diamond Disciples Cup",
      emoji: "⚾",
      teamId: null,
      seasonLabel: "2025 MLB",
      blurb: "Summer league hardware for the watch-party faithful.",
    },
  ];
}

export function allPlayers(sport: SportId): Player[] {
  return playersFor(sport);
}

export function playerMap(sport: SportId): Map<string, Player> {
  return new Map(allPlayers(sport).map((p) => [p.id, p]));
}

function buildTeams(sport: SportId, players: Player[]): { teams: Team[]; freeAgents: string[] } {
  const slots = SLOT_TEMPLATES[sport];
  const pool = [...players];
  const teams: Team[] = [];

  for (let i = 0; i < 10; i++) {
    const isUser = i === 9;
    const roster = slots.map((slot) => {
      // Prefer position match from remaining pool
      const posWanted =
        slot === "FLEX" || slot === "UTIL" || slot === "BN"
          ? null
          : slot;
      let idx = posWanted
        ? pool.findIndex((p) => p.position === posWanted)
        : 0;
      if (idx < 0) idx = 0;
      if (pool.length === 0) {
        return { slot, playerId: null };
      }
      const [picked] = pool.splice(idx, 1);
      return { slot, playerId: picked?.id ?? null };
    });

    teams.push({
      id: `${sport}-t${i + 1}`,
      name: TEAM_NAMES[sport][i] ?? `Team ${i + 1}`,
      ownerName: isUser ? "You" : (OWNERS[i] ?? `Manager ${i + 1}`),
      isUser,
      avatarHue: (i * 36 + (sport === "nfl" ? 0 : sport === "cfb" ? 12 : 24)) % 360,
      roster,
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      beaconTokens: BEACON_TOKEN_START,
    });
  }

  return { teams, freeAgents: pool.map((p) => p.id) };
}

/** Empty rosters + full FA pool — ready for draft night. */
function buildEmptyTeams(
  sport: SportId,
  players: Player[],
): { teams: Team[]; freeAgents: string[] } {
  const slots = SLOT_TEMPLATES[sport];
  const teams: Team[] = [];
  for (let i = 0; i < 10; i++) {
    const isUser = i === 9;
    teams.push({
      id: `${sport}-t${i + 1}`,
      name: TEAM_NAMES[sport][i] ?? `Team ${i + 1}`,
      ownerName: isUser ? "You" : (OWNERS[i] ?? `Manager ${i + 1}`),
      isUser,
      avatarHue:
        (i * 36 + (sport === "nfl" ? 0 : sport === "cfb" ? 12 : 24)) % 360,
      roster: slots.map((slot) => ({ slot, playerId: null })),
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      beaconTokens: BEACON_TOKEN_START,
    });
  }
  return { teams, freeAgents: players.map((p) => p.id) };
}

function simulateThroughWeek(
  league: League,
  throughWeek: number,
  players: Map<string, Player>,
): void {
  for (const m of league.matchups) {
    if (m.week > throughWeek) continue;
    const home = league.teams.find((t) => t.id === m.home.teamId)!;
    const away = league.teams.find((t) => t.id === m.away.teamId)!;

    const allIds = new Set<string>();
    for (const t of [home, away]) {
      for (const s of t.roster) {
        if (s.playerId) allIds.add(s.playerId);
      }
    }

    const pts = new Map<string, number>();
    for (const pid of allIds) {
      const p = players.get(pid);
      if (!p) continue;
      const score = simPlayerPoints(p.projection, m.week, pid);
      pts.set(pid, score);
    }

    const homePts: Record<string, number> = {};
    const awayPts: Record<string, number> = {};
    for (const s of home.roster) {
      if (s.playerId) homePts[s.playerId] = pts.get(s.playerId) ?? 0;
    }
    for (const s of away.roster) {
      if (s.playerId) awayPts[s.playerId] = pts.get(s.playerId) ?? 0;
    }

    const starters = new Set(
      home.roster.filter((s) => s.slot !== "BN").map((s) => s.slot),
    );

    m.home.playerPoints = homePts;
    m.away.playerPoints = awayPts;
    m.home.points = scoreTeamWeek(home, pts, starters);
    m.away.points = scoreTeamWeek(away, pts, starters);
    m.complete = m.week < league.currentWeek;

    if (m.complete) {
      home.pointsFor += m.home.points;
      home.pointsAgainst += m.away.points;
      away.pointsFor += m.away.points;
      away.pointsAgainst += m.home.points;
      if (m.home.points > m.away.points) {
        home.wins += 1;
        away.losses += 1;
      } else if (m.away.points > m.home.points) {
        away.wins += 1;
        home.losses += 1;
      } else {
        home.ties += 1;
        away.ties += 1;
      }
      m.settled = true;
    }
  }
}

const LEAGUE_META: Record<
  SportId,
  { name: string; code: string; totalWeeks: number; seasonYear: number }
> = {
  nfl: {
    name: "LBC Beacon NFL",
    code: "BEACON-NFL",
    totalWeeks: NFL_2026.totalWeeks,
    seasonYear: NFL_2026.seasonYear,
  },
  cfb: {
    name: "LBC Beacon CFB",
    code: "BEACON-CFB",
    totalWeeks: CFB_2026.totalWeeks,
    seasonYear: CFB_2026.seasonYear,
  },
  mlb: {
    name: "LBC Beacon Home Run League",
    code: "BEACON-HR",
    totalWeeks: 12,
    seasonYear: 2026,
  },
};

/** Featured MLB week for buddy demos (mid-season action). */
export const MLB_DEMO_WEEK = 12;

/** Mid-season demo week when loading feature previews (not real calendar). */
const DEMO_CURRENT_WEEK: Record<SportId, number> = {
  nfl: 4,
  cfb: 5,
  mlb: 1,
};

export type LeagueSeedMode = "preseason" | "midseason-demo";

function defaultSeedMode(sport: SportId): LeagueSeedMode {
  // Football starts undrafted for Sept; MLB shell can stay demo-filled.
  return sport === "mlb" ? "midseason-demo" : "preseason";
}

export function createLeague(
  sport: SportId,
  joined = false,
  opts?: { mode?: LeagueSeedMode },
): League {
  const mode = opts?.mode ?? defaultSeedMode(sport);
  const meta = LEAGUE_META[sport];
  const players = playersFor(sport);
  const pmap = new Map(players.map((p) => [p.id, p]));
  const filled = mode === "midseason-demo";
  const { teams, freeAgents } = filled
    ? buildTeams(sport, players)
    : buildEmptyTeams(sport, players);

  const currentWeek = filled ? DEMO_CURRENT_WEEK[sport] : 1;
  const phase: LeaguePhase = filled ? "regular" : "preseason";

  // Build matchups
  const ids = teams.map((t) => t.id);
  const matchups: League["matchups"] = [];
  for (let week = 1; week <= meta.totalWeeks; week++) {
    const order = [...ids];
    // rotate
    for (let r = 0; r < (week - 1) % (ids.length - 1); r++) {
      const last = order.pop()!;
      order.splice(1, 0, last);
    }
    for (let i = 0; i < order.length / 2; i++) {
      const homeId = order[i]!;
      const awayId = order[order.length - 1 - i]!;
      matchups.push({
        id: `${sport}-w${week}-${i}`,
        week,
        home: { teamId: homeId, points: 0, playerPoints: {} },
        away: { teamId: awayId, points: 0, playerPoints: {} },
        complete: false,
      });
    }
  }

  const rounds = SLOT_TEMPLATES[sport].length;
  const seasonKick =
    sport === "nfl"
      ? NFL_2026.kickoffLabel
      : sport === "cfb"
        ? CFB_2026.kickoffLabel
        : "this season";
  const verse = randomVerse(sport);
  const chatSeed: ChatMessage[] = [
    {
      id: `${sport}-sys-1`,
      sport,
      kind: "system",
      author: "Beacon Bot",
      teamId: null,
      text: filled
        ? `Welcome to ${meta.name}! Fellowship first — use Beacon Tokens (not money) for free agents.`
        : `Welcome to ${meta.name} ${meta.seasonYear}! Undrafted Week 1 — draft before kickoff ${seasonKick}. Beacon Tokens start at ${BEACON_TOKEN_START}.`,
      at: new Date(Date.UTC(2026, 7, 1, 10, 0)).toISOString(),
    },
    {
      id: `${sport}-v-1`,
      sport,
      kind: "verse",
      author: "Sister Joy",
      teamId: teams[1]?.id ?? null,
      text: verse.text,
      verseRef: verse.ref,
      at: new Date(Date.UTC(2026, 7, 1, 10, 5)).toISOString(),
    },
    {
      id: `${sport}-c-1`,
      sport,
      kind: "chat",
      author: "Deacon Ray",
      teamId: teams[2]?.id ?? null,
      text: filled
        ? "Who's staying after service for the watch party? Snacks in the fellowship hall!"
        : "Draft night on the calendar — claim your team and bring a snack for the fellowship hall!",
      at: new Date(Date.UTC(2026, 7, 1, 10, 12)).toISOString(),
    },
  ];

  const league: League = {
    id: `league-${sport}`,
    sport,
    name: meta.name,
    code: meta.code,
    teamCount: 10,
    currentWeek,
    totalWeeks: meta.totalWeeks,
    seasonYear: meta.seasonYear,
    phase,
    playoffSpots: PLAYOFF_SPOTS,
    teams,
    matchups,
    freeAgents,
    joined,
    userTeamId: joined ? (teams.find((t) => t.isUser)?.id ?? null) : null,
    draft: filled
      ? draftFromRosterFill(teams, rounds)
      : emptyDraft(
          teams.map((t) => t.id),
          rounds,
        ),
    faAuctions: [],
    chat: chatSeed,
    watchParty: {
      title: "After-service watch party",
      afterService: true,
      whenLabel: "Sunday · fellowship hall after service",
      rsvps: {},
    },
    pinnedVerseId: chatSeed.find((m) => m.kind === "verse")?.id ?? null,
    trades: [],
    weekRecaps: filled ? weekRecapsFor(sport, currentWeek) : [],
    lineupsLocked: false,
    commissionerNote: filled
      ? "Welcome to Beacon League — fellowship first, compete with joy."
      : `${meta.seasonYear} season prep — join with ${meta.code}, claim a team, draft, then Week 1 ${seasonKick}.`,
    activity: [] as ActivityItem[],
  };

  if (filled) {
    simulateThroughWeek(league, currentWeek, pmap);

    league.matchups = league.matchups.map((m) => {
      if (m.week !== currentWeek) {
        return m.week < currentWeek
          ? { ...m, liveProgress: 100, gamesLive: 0, gamesTotal: 8 }
          : { ...m, liveProgress: 0, gamesLive: 0, gamesTotal: 8 };
      }
      return {
        ...m,
        liveProgress: 48 + (m.id.length % 20),
        gamesLive: 3,
        gamesTotal: 8,
        complete: false,
      };
    });

    league.activity = [
      {
        id: `${sport}-act-1`,
        sport,
        kind: "commissioner",
        title: "Commissioner note",
        body: league.commissionerNote ?? "",
        at: new Date(Date.UTC(2026, 7, 2, 9, 0)).toISOString(),
        href: `/sport/${sport}`,
      },
      {
        id: `${sport}-act-2`,
        sport,
        kind: "system",
        title: "Scoreboard is live",
        body: `Week ${currentWeek} games are tracking — open Live scores for win probability.`,
        at: new Date(Date.UTC(2026, 7, 2, 12, 0)).toISOString(),
        href: `/sport/${sport}/scoreboard`,
      },
      {
        id: `${sport}-act-3`,
        sport,
        kind: "chat",
        title: "Fellowship chat",
        body: "Deacon Ray: Who’s at the watch party after service?",
        at: new Date(Date.UTC(2026, 7, 2, 13, 0)).toISOString(),
        href: `/sport/${sport}/fellowship`,
      },
    ];
  } else {
    league.matchups = league.matchups.map((m) => ({
      ...m,
      liveProgress: 0,
      gamesLive: 0,
      gamesTotal: 8,
      complete: false,
    }));
    league.activity = [
      {
        id: `${sport}-act-pre-1`,
        sport,
        kind: "commissioner",
        title: `${meta.seasonYear} season open`,
        body: league.commissionerNote ?? "",
        at: new Date().toISOString(),
        href: `/sport/${sport}/draft`,
      },
      {
        id: `${sport}-act-pre-2`,
        sport,
        kind: "system",
        title: "Draft not started",
        body: "Rosters are empty — open Draft when managers are ready.",
        at: new Date().toISOString(),
        href: `/sport/${sport}/draft`,
      },
    ];
  }

  return league;
}

export { SLOT_TEMPLATES };

export function createInitialLeagues(): Record<SportId, League> {
  return {
    nfl: createLeague("nfl", false),
    cfb: createLeague("cfb", false),
    mlb: createLeague("mlb", false),
  };
}
