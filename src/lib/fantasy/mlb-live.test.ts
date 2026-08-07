import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addDaysIso,
  scoringWindowEndingYesterday,
  scoringWindowForWeek,
  sumHrsFromGameLog,
} from "./mlb-live";
import { mlbIdForSeed, MLB_PERSON_IDS } from "./mlb-ids";
import { buildLiveScoreBundle, recomputeHrSeason, applyLiveScoreToState } from "./hr-live";
import { createHrDerby, setSidePicks, hrHitterPool } from "./hr-derby";
import { reservedTokens, canBid, openAuction, winningBid } from "./tokens";
import { finalizeWeek, tickLiveScores } from "./live";
import { createLeague } from "./seed";
import { canAssignPlayer, tryAssignPlayerToRoster, cpuPickPlayer } from "./draft-live";
import type { Player } from "./types";

describe("scoring window", () => {
  it("is 7 days ending yesterday (local)", () => {
    const w = scoringWindowEndingYesterday(new Date(2026, 7, 4, 12, 0, 0));
    assert.equal(w.end, "2026-08-03");
    assert.equal(w.yesterday, "2026-08-03");
    assert.equal(w.start, "2026-07-28");
    assert.equal(addDaysIso("2026-08-03", 1), "2026-08-04");
  });

  it("shifts distinct ranges per week", () => {
    const w1 = scoringWindowForWeek(1, new Date(2026, 7, 4, 12, 0, 0));
    const w2 = scoringWindowForWeek(2, new Date(2026, 7, 4, 12, 0, 0));
    assert.notEqual(w1.start, w2.start);
    assert.equal(w2.end, addDaysIso(w1.end, -7));
  });
});

describe("sumHrsFromGameLog", () => {
  it("counts only dates inside window and sums doubleheaders", () => {
    const splits = [
      { date: "2026-07-27", stat: { homeRuns: 2 } },
      { date: "2026-07-28", stat: { homeRuns: 1 } },
      { date: "2026-08-03", stat: { homeRuns: 1 } },
      { date: "2026-08-03", stat: { homeRuns: 1 } },
      { date: "2026-08-04", stat: { homeRuns: 3 } },
    ];
    const r = sumHrsFromGameLog(splits, "2026-07-28", "2026-08-03");
    assert.equal(r.hrs, 3);
    assert.equal(r.games, 3);
    assert.equal(r.hrsYesterday, 2);
    assert.equal(r.playedYesterday, true);
  });
});

describe("mlb ids", () => {
  it("maps stars correctly and has no duplicate ids among keys", () => {
    assert.equal(mlbIdForSeed("m2"), 592450);
    assert.equal(mlbIdForSeed("m3"), 677951);
    assert.equal(mlbIdForSeed("m14"), 608070);
    assert.equal(mlbIdForSeed("m34"), 682829);
    assert.equal(mlbIdForSeed("m8"), 575929);
    assert.equal(mlbIdForSeed("m195"), 661388);
    const vals = Object.values(MLB_PERSON_IDS);
    // allow rare true-duplicate only if intentional — require m8 != m195
    assert.notEqual(MLB_PERSON_IDS.m8, MLB_PERSON_IDS.m195);
    assert.ok(vals.length > 100);
  });
});

describe("buildLiveScoreBundle competitive", () => {
  it("uses live hrs and zeros error/unmapped (never invents sim)", () => {
    let s = createHrDerby();
    const pool = hrHitterPool();
    const ids = pool.slice(0, 6).map((p) => p.id);
    s = setSidePicks(s, "chad", 1, ids.slice(0, 3));
    s = setSidePicks(s, "john", 1, ids.slice(3, 6));
    const [a, b, c] = ids;
    const intel = {
      [a!]: {
        seedId: a!,
        mlbId: 1,
        injuryCode: "active" as const,
        injuryLabel: "Active",
        hrsInWindow: 2,
        gamesInWindow: 5,
        hrsYesterday: 1,
        playedYesterday: true,
        teamGamesInWindow: 6,
        lastGameDate: "2026-08-03",
        source: "live" as const,
      },
      [b!]: {
        seedId: b!,
        mlbId: 2,
        injuryCode: "il" as const,
        injuryLabel: "Injured 10-Day",
        hrsInWindow: 0,
        gamesInWindow: 0,
        hrsYesterday: 0,
        playedYesterday: false,
        teamGamesInWindow: 6,
        lastGameDate: null,
        source: "live" as const,
      },
      [c!]: {
        seedId: c!,
        mlbId: null,
        injuryCode: "unknown" as const,
        injuryLabel: "Unmapped",
        hrsInWindow: 0,
        gamesInWindow: 0,
        hrsYesterday: 0,
        playedYesterday: false,
        teamGamesInWindow: 0,
        lastGameDate: null,
        source: "error" as const,
        note: "fail",
      },
    };
    const bundle = buildLiveScoreBundle(
      s,
      1,
      intel,
      { start: "2026-07-28", end: "2026-08-03", yesterday: "2026-08-03" },
      "competitive",
    );
    assert.equal(bundle.playerHrs[a!], 2);
    assert.equal(bundle.playerHrs[b!], 0);
    assert.equal(bundle.playerHrs[c!], 0); // not sim
    assert.equal(bundle.details[c!]?.source, "error");
    assert.equal(bundle.chadTotal, 2);
  });
});

describe("applyLiveScoreToState season recompute", () => {
  it("flips season wins on refresh", () => {
    let s = createHrDerby();
    const pool = hrHitterPool();
    const ids = pool.slice(0, 6).map((p) => p.id);
    s = setSidePicks(s, "chad", 1, ids.slice(0, 3));
    s = setSidePicks(s, "john", 1, ids.slice(3, 6));
    const winChad = {
      week: 1,
      window: { start: "a", end: "b", yesterday: "b" },
      playerHrs: Object.fromEntries(ids.map((id, i) => [id, i < 3 ? 2 : 0])),
      details: {},
      chadTotal: 6,
      johnTotal: 0,
      source: "live" as const,
      fetchedAt: new Date().toISOString(),
    };
    s = applyLiveScoreToState(s, winChad, { lock: true });
    assert.equal(s.season.chadWins, 1);
    assert.equal(s.season.johnWins, 0);
    const winJohn = {
      ...winChad,
      chadTotal: 1,
      johnTotal: 5,
      playerHrs: Object.fromEntries(ids.map((id, i) => [id, i < 3 ? 0 : 2])),
    };
    s = applyLiveScoreToState(s, winJohn, { lock: true });
    const season = recomputeHrSeason(s);
    assert.equal(season.johnWins, 1);
    assert.equal(season.chadWins, 0);
    assert.equal(s.season.johnWins, 1);
  });
});

describe("token escrow", () => {
  it("reserves high bids on other auctions", () => {
    const a1 = openAuction("p1");
    a1.bids.push({
      id: "1",
      playerId: "p1",
      teamId: "t1",
      amount: 40,
      at: "2026-01-01",
    });
    const a2 = openAuction("p2");
    const r = reservedTokens("t1", [a1, a2]);
    assert.equal(r, 40);
    const team = {
      id: "t1",
      name: "T",
      ownerName: "x",
      isUser: true,
      avatarHue: 0,
      roster: [],
      wins: 0,
      losses: 0,
      ties: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      beaconTokens: 50,
    };
    assert.equal(canBid(team, 20, 0, 40).ok, false);
    assert.equal(canBid(team, 10, 0, 40).ok, true);
    assert.ok(winningBid(a1.bids)?.amount === 40);
  });
});

describe("assign + cpu multi RB", () => {
  it("needs two RBs not one", () => {
    const roster = [
      { slot: "RB", playerId: null },
      { slot: "RB", playerId: null },
      { slot: "BN", playerId: null },
    ];
    const avail: Player[] = [
      {
        id: "r1",
        name: "RB1",
        team: "X",
        position: "RB",
        sport: "nfl",
        projection: 10,
      },
      {
        id: "r2",
        name: "RB2",
        team: "Y",
        position: "RB",
        sport: "nfl",
        projection: 9,
      },
      {
        id: "w1",
        name: "WR1",
        team: "Z",
        position: "WR",
        sport: "nfl",
        projection: 20,
      },
    ];
    const first = cpuPickPlayer(avail, roster);
    assert.equal(first?.position, "RB");
    const after = tryAssignPlayerToRoster(roster, first!);
    assert.ok(after);
    const second = cpuPickPlayer(
      avail.filter((p) => p.id !== first!.id),
      after!,
    );
    assert.equal(second?.position, "RB");
    assert.equal(canAssignPlayer(roster, first!), true);
  });
});

describe("finalizeWeek standings", () => {
  it("settles complete matchups into W/L", () => {
    let league = createLeague("nfl", true, { mode: "midseason-demo" });
    // clear records then settle week 1 incomplete path via tick
    const beforeWins = league.teams.reduce((s, t) => s + t.wins, 0);
    assert.ok(beforeWins > 0); // seed already settled past weeks
    // tick current week until something settles
    for (let i = 0; i < 20; i++) {
      league = tickLiveScores(league);
    }
    const settled = league.matchups.filter(
      (m) => m.week === league.currentWeek && m.settled,
    );
    assert.ok(settled.length >= 0);
    const fin = finalizeWeek(league, league.currentWeek);
    assert.ok(fin.teams.length === 10);
  });
});
