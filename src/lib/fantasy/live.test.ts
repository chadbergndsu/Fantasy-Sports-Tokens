import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createLeague } from "./seed";
import {
  computeWeeklyAwards,
  enrichMatchup,
  tickLiveScores,
  winProbability,
} from "./live";
import { buildResearchBoard } from "./research";

describe("winProbability", () => {
  it("favors leader late", () => {
    const early = winProbability(90, 80, 20);
    const late = winProbability(90, 80, 95);
    assert.ok(late > early);
    assert.ok(late > 50);
  });
});

describe("enrichMatchup + awards", () => {
  it("enriches current week and computes awards", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    const m = league.matchups.find((x) => x.week === league.currentWeek)!;
    const e = enrichMatchup(league, m);
    assert.ok(e.homeWin + e.awayWin > 99);
    assert.ok(e.progress >= 0 && e.progress <= 100);

    const awards = computeWeeklyAwards(league, Math.max(1, league.currentWeek - 1));
    if (awards) {
      assert.ok(awards.highScore >= 0);
    }
  });
});

describe("tickLiveScores", () => {
  it("advances live progress", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    const before = league.matchups.find((m) => m.week === league.currentWeek)!;
    const p0 = before.liveProgress ?? 0;
    const next = tickLiveScores(league);
    const after = next.matchups.find((m) => m.id === before.id)!;
    assert.ok((after.liveProgress ?? 0) >= p0);
  });
});

describe("research board", () => {
  it("returns sorted cards", () => {
    const league = createLeague("mlb", true);
    const board = buildResearchBoard(league);
    assert.ok(board.length > 10);
    assert.ok(board[0]!.startScore >= board[board.length - 1]!.startScore);
  });
});
