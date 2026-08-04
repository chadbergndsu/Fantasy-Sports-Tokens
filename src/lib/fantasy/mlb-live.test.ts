import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addDaysIso,
  scoringWindowEndingYesterday,
  sumHrsFromGameLog,
} from "./mlb-live";
import { mlbIdForSeed } from "./mlb-ids";
import { buildLiveScoreBundle } from "./hr-live";
import { createHrDerby, setSidePicks, hrHitterPool } from "./hr-derby";

describe("scoring window", () => {
  it("is 7 days ending yesterday", () => {
    const w = scoringWindowEndingYesterday(new Date("2026-08-04T12:00:00Z"));
    assert.equal(w.end, "2026-08-03");
    assert.equal(w.yesterday, "2026-08-03");
    assert.equal(w.start, "2026-07-28");
    assert.equal(addDaysIso("2026-08-03", 1), "2026-08-04");
  });
});

describe("sumHrsFromGameLog", () => {
  it("counts only dates inside window", () => {
    const splits = [
      { date: "2026-07-27", stat: { homeRuns: 2 } },
      { date: "2026-07-28", stat: { homeRuns: 1 } },
      { date: "2026-08-03", stat: { homeRuns: 1 } },
      { date: "2026-08-04", stat: { homeRuns: 3 } },
    ];
    const r = sumHrsFromGameLog(splits, "2026-07-28", "2026-08-03");
    assert.equal(r.hrs, 2);
    assert.equal(r.games, 2);
    assert.equal(r.hrsYesterday, 1);
    assert.equal(r.playedYesterday, true);
  });
});

describe("mlb ids", () => {
  it("maps Judge and Witt", () => {
    assert.equal(mlbIdForSeed("m2"), 592450);
    assert.equal(mlbIdForSeed("m3"), 677951);
  });
});

describe("buildLiveScoreBundle", () => {
  it("uses live hrs when present", () => {
    let s = createHrDerby();
    const pool = hrHitterPool();
    const a = pool[0]!.id;
    const b = pool[1]!.id;
    const c = pool[2]!.id;
    const d = pool[3]!.id;
    const e = pool[4]!.id;
    const f = pool[5]!.id;
    s = setSidePicks(s, "chad", 1, [a, b, c]);
    s = setSidePicks(s, "john", 1, [d, e, f]);
    const intel = {
      [a]: {
        seedId: a,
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
      [b]: {
        seedId: b,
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
        note: "On list: Injured 10-Day",
      },
      [c]: {
        seedId: c,
        mlbId: 3,
        injuryCode: "active" as const,
        injuryLabel: "Active",
        hrsInWindow: 1,
        gamesInWindow: 4,
        hrsYesterday: 0,
        playedYesterday: false,
        teamGamesInWindow: 5,
        lastGameDate: "2026-08-02",
        source: "live" as const,
      },
    };
    // d,e,f missing → sim
    const bundle = buildLiveScoreBundle(
      s,
      1,
      intel,
      { start: "2026-07-28", end: "2026-08-03", yesterday: "2026-08-03" },
    );
    assert.equal(bundle.playerHrs[a], 2);
    assert.equal(bundle.playerHrs[b], 0);
    assert.equal(bundle.details[b]?.injuryCode, "il");
    assert.equal(bundle.chadTotal, 3);
    assert.ok(bundle.johnTotal >= 0);
    assert.equal(bundle.source, "mixed");
  });
});
