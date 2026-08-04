import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createLeague, playerMap } from "./seed";
import {
  computePowerRanks,
  optimizedLineup,
  startSitCoach,
} from "./coach";

describe("startSitCoach", () => {
  it("returns advice for user roster", () => {
    const league = createLeague("nfl", true);
    const team = league.teams.find((t) => t.isUser)!;
    const advice = startSitCoach(team, playerMap("nfl"), league.currentWeek);
    assert.ok(advice.length > 0);
    assert.ok(advice.every((a) => a.score >= 0));
  });
});

describe("optimizedLineup", () => {
  it("fills starter slots first", () => {
    const league = createLeague("nfl", true);
    const team = league.teams.find((t) => t.isUser)!;
    const opt = optimizedLineup(team, playerMap("nfl"), league.currentWeek);
    const starters = opt.filter((s) => s.slot !== "BN");
    assert.ok(starters.some((s) => s.playerId));
  });
});

describe("computePowerRanks", () => {
  it("ranks all teams", () => {
    const league = createLeague("cfb", true);
    const ranks = computePowerRanks(league);
    assert.equal(ranks.length, 10);
    assert.equal(ranks[0]!.rank, 1);
    assert.ok(ranks[0]!.score >= ranks[9]!.score);
  });
});
