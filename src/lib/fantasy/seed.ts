import type {
  ActivityItem,
  ChatMessage,
  League,
  Player,
  SportId,
  Team,
  Trophy,
  WeekBibleRecap,
} from "./types";
import { BEACON_TOKEN_START, PLAYOFF_SPOTS } from "./types";
import { simPlayerPoints, scoreTeamWeek } from "./logic";
import { draftFromRosterFill } from "./draft-live";
import { randomVerse, VERSES } from "./bible";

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

const OWNERS = [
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
];

const NFL_PLAYERS: Omit<Player, "sport">[] = [
  { id: "n1", name: "J. Allen", team: "BUF", position: "QB", projection: 22 },
  { id: "n2", name: "P. Mahomes", team: "KC", position: "QB", projection: 21 },
  { id: "n3", name: "L. Jackson", team: "BAL", position: "QB", projection: 20 },
  { id: "n4", name: "C. McCaffrey", team: "SF", position: "RB", projection: 19 },
  { id: "n5", name: "B. Hall", team: "NYJ", position: "RB", projection: 15 },
  { id: "n6", name: "S. Barkley", team: "PHI", position: "RB", projection: 18 },
  { id: "n7", name: "J. Gibbs", team: "DET", position: "RB", projection: 16 },
  { id: "n8", name: "D. Henry", team: "BAL", position: "RB", projection: 15 },
  { id: "n9", name: "T. Hill", team: "MIA", position: "WR", projection: 16 },
  { id: "n10", name: "J. Jefferson", team: "MIN", position: "WR", projection: 17 },
  { id: "n11", name: "C. Lamb", team: "DAL", position: "WR", projection: 15 },
  { id: "n12", name: "A. St. Brown", team: "DET", position: "WR", projection: 14 },
  { id: "n13", name: "G. Wilson", team: "NYJ", position: "WR", projection: 13 },
  { id: "n14", name: "D. Adams", team: "NYJ", position: "WR", projection: 13 },
  { id: "n15", name: "T. Kelce", team: "KC", position: "TE", projection: 12 },
  { id: "n16", name: "M. Andrews", team: "BAL", position: "TE", projection: 10 },
  { id: "n17", name: "G. Kittle", team: "SF", position: "TE", projection: 11 },
  { id: "n18", name: "J. Tucker", team: "BAL", position: "K", projection: 9 },
  { id: "n19", name: "H. Butker", team: "KC", position: "K", projection: 8 },
  { id: "n20", name: "49ers D/ST", team: "SF", position: "DST", projection: 8 },
  { id: "n21", name: "Ravens D/ST", team: "BAL", position: "DST", projection: 9 },
  { id: "n22", name: "Bills D/ST", team: "BUF", position: "DST", projection: 8 },
  { id: "n23", name: "J. Chase", team: "CIN", position: "WR", projection: 16 },
  { id: "n24", name: "A. Kamara", team: "NO", position: "RB", projection: 14 },
  { id: "n25", name: "D. Achane", team: "MIA", position: "RB", projection: 14 },
  { id: "n26", name: "M. Evans", team: "TB", position: "WR", projection: 12 },
  { id: "n27", name: "T. McBride", team: "ARI", position: "TE", projection: 11 },
  { id: "n28", name: "J. Meyers", team: "LV", position: "WR", projection: 11 },
  { id: "n29", name: "K. Williams", team: "LAR", position: "RB", projection: 13 },
  { id: "n30", name: "Y. Koo", team: "ATL", position: "K", projection: 8 },
  { id: "n31", name: "Cowboys D/ST", team: "DAL", position: "DST", projection: 7 },
  { id: "n32", name: "J. Hurts", team: "PHI", position: "QB", projection: 20 },
  { id: "n33", name: "C. Stroud", team: "HOU", position: "QB", projection: 18 },
  { id: "n34", name: "N. Collins", team: "HOU", position: "WR", projection: 13 },
  { id: "n35", name: "R. White", team: "TB", position: "RB", projection: 12 },
  { id: "n36", name: "D. Knx", team: "BUF", position: "TE", projection: 9 },
  { id: "n37", name: "Bears D/ST", team: "CHI", position: "DST", projection: 7 },
  { id: "n38", name: "C. Boswell", team: "PIT", position: "K", projection: 8 },
  { id: "n39", name: "Z. Flowers", team: "BAL", position: "WR", projection: 12 },
  { id: "n40", name: "J. Conner", team: "ARI", position: "RB", projection: 12 },
];

const CFB_PLAYERS: Omit<Player, "sport">[] = [
  { id: "c1", name: "C. Ward", team: "MIA", position: "QB", projection: 24 },
  { id: "c2", name: "D. Gabriel", team: "ORE", position: "QB", projection: 22 },
  { id: "c3", name: "C. Beck", team: "UGA", position: "QB", projection: 20 },
  { id: "c4", name: "A. Jeanty", team: "BSU", position: "RB", projection: 22 },
  { id: "c5", name: "O. Hampton", team: "UNC", position: "RB", projection: 18 },
  { id: "c6", name: "Q. Judkins", team: "OSU", position: "RB", projection: 17 },
  { id: "c7", name: "T. Henderson", team: "OSU", position: "RB", projection: 16 },
  { id: "c8", name: "T. Hunter", team: "COL", position: "WR", projection: 18 },
  { id: "c9", name: "E. Smith", team: "OSU", position: "WR", projection: 16 },
  { id: "c10", name: "L. Burden", team: "MIZ", position: "WR", projection: 15 },
  { id: "c11", name: "X. Worthy*", team: "TEX", position: "WR", projection: 14 },
  { id: "c12", name: "B. Lovett", team: "UGA", position: "WR", projection: 13 },
  { id: "c13", name: "C. Loveland", team: "MICH", position: "TE", projection: 12 },
  { id: "c14", name: "H. Taylor", team: "ND", position: "TE", projection: 10 },
  { id: "c15", name: "UGA K", team: "UGA", position: "K", projection: 9 },
  { id: "c16", name: "OSU K", team: "OSU", position: "K", projection: 8 },
  { id: "c17", name: "Georgia D", team: "UGA", position: "DST", projection: 10 },
  { id: "c18", name: "Ohio St D", team: "OSU", position: "DST", projection: 9 },
  { id: "c19", name: "Oregon D", team: "ORE", position: "DST", projection: 8 },
  { id: "c20", name: "Alabama D", team: "ALA", position: "DST", projection: 9 },
  { id: "c21", name: "J. Milroe", team: "ALA", position: "QB", projection: 21 },
  { id: "c22", name: "K. Monangai", team: "RUT", position: "RB", projection: 14 },
  { id: "c23", name: "E. Badger", team: "FLA", position: "WR", projection: 13 },
  { id: "c24", name: "B. Frazier", team: "FSU", position: "TE", projection: 9 },
  { id: "c25", name: "Miami K", team: "MIA", position: "K", projection: 8 },
  { id: "c26", name: "Texas D", team: "TEX", position: "DST", projection: 8 },
  { id: "c27", name: "R. Davis", team: "UGA", position: "RB", projection: 15 },
  { id: "c28", name: "C. Ewers", team: "TEX", position: "QB", projection: 19 },
  { id: "c29", name: "M. Harrison Jr*", team: "OSU", position: "WR", projection: 15 },
  { id: "c30", name: "Notre Dame D", team: "ND", position: "DST", projection: 8 },
  { id: "c31", name: "J. Arnold", team: "TEX", position: "WR", projection: 12 },
  { id: "c32", name: "D. Sampson", team: "UNC", position: "RB", projection: 13 },
  { id: "c33", name: "Penn St K", team: "PSU", position: "K", projection: 8 },
  { id: "c34", name: "T. Edwards", team: "MICH", position: "RB", projection: 14 },
  { id: "c35", name: "B. Coleman", team: "BAY", position: "WR", projection: 12 },
  { id: "c36", name: "Penn St D", team: "PSU", position: "DST", projection: 8 },
  { id: "c37", name: "K. Klubnik", team: "CLEM", position: "QB", projection: 18 },
  { id: "c38", name: "C. Hilton", team: "CLEM", position: "WR", projection: 12 },
  { id: "c39", name: "Michigan D", team: "MICH", position: "DST", projection: 8 },
  { id: "c40", name: "Alabama K", team: "ALA", position: "K", projection: 8 },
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
      blurb: "Awaiting this season’s champion — fellowship first.",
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
    }
  }
}

const LEAGUE_META: Record<
  SportId,
  { name: string; code: string; currentWeek: number; totalWeeks: number }
> = {
  nfl: {
    name: "LBC Beacon NFL",
    code: "BEACON-NFL",
    currentWeek: 4,
    totalWeeks: 17,
  },
  cfb: {
    name: "LBC Beacon CFB",
    code: "BEACON-CFB",
    currentWeek: 5,
    totalWeeks: 14,
  },
  mlb: {
    name: "LBC Beacon MLB",
    code: "BEACON-MLB",
    currentWeek: 12,
    totalWeeks: 24,
  },
};

/** Featured MLB week for buddy demos (mid-season action). */
export const MLB_DEMO_WEEK = 12;

export function createLeague(sport: SportId, joined = false): League {
  const meta = LEAGUE_META[sport];
  const players = playersFor(sport);
  const pmap = new Map(players.map((p) => [p.id, p]));
  const { teams, freeAgents } = buildTeams(sport, players);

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
  const verse = randomVerse(sport);
  const chatSeed: ChatMessage[] = [
    {
      id: `${sport}-sys-1`,
      sport,
      kind: "system",
      author: "Beacon Bot",
      teamId: null,
      text: `Welcome to ${meta.name}! Fellowship first — use Beacon Tokens (not money) for free agents.`,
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
      text: "Who's staying after service for the watch party? Snacks in the fellowship hall!",
      at: new Date(Date.UTC(2026, 7, 1, 10, 12)).toISOString(),
    },
  ];

  const league: League = {
    id: `league-${sport}`,
    sport,
    name: meta.name,
    code: meta.code,
    teamCount: 10,
    currentWeek: meta.currentWeek,
    totalWeeks: meta.totalWeeks,
    playoffSpots: PLAYOFF_SPOTS,
    teams,
    matchups,
    freeAgents,
    joined,
    userTeamId: joined ? teams.find((t) => t.isUser)?.id ?? null : null,
    draft: draftFromRosterFill(teams, rounds),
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
    weekRecaps: weekRecapsFor(sport, meta.currentWeek),
    lineupsLocked: false,
    commissionerNote: "Welcome to Beacon League — fellowship first, compete with joy.",
    activity: [] as ActivityItem[],
  };

  simulateThroughWeek(league, meta.currentWeek, pmap);

  // Mark current week as "live" with partial progress for scoreboard drama
  league.matchups = league.matchups.map((m) => {
    if (m.week !== meta.currentWeek) {
      return m.week < meta.currentWeek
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
      body: `Week ${meta.currentWeek} games are tracking — open Live scores for win probability.`,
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
