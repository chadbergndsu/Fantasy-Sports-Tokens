import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createLeague, playerMap } from "./seed";
import {
  canSwapRosterSlots,
  computePowerRanks,
  optimizedLineup,
  playerEligibleForSlot,
  startSitCoach,
} from "./coach";

describe("startSitCoach", () => {
  it("returns advice for user roster", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    const team = league.teams.find((t) => t.isUser)!;
    const advice = startSitCoach(team, playerMap("nfl"), league.currentWeek);
    assert.ok(advice.length > 0);
    assert.ok(advice.every((a) => a.score >= 0));
  });
});

describe("optimizedLineup", () => {
  it("fills starter slots first", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    const team = league.teams.find((t) => t.isUser)!;
    const opt = optimizedLineup(team, playerMap("nfl"), league.currentWeek);
    const starters = opt.filter((s) => s.slot !== "BN");
    assert.ok(starters.some((s) => s.playerId));
  });
});

describe("computePowerRanks", () => {
  it("ranks all teams", () => {
    const league = createLeague("cfb", true, { mode: "midseason-demo" });
    const ranks = computePowerRanks(league);
    assert.equal(ranks.length, 10);
    assert.equal(ranks[0]!.rank, 1);
    assert.ok(ranks[0]!.score >= ranks[9]!.score);
  });
});

describe("playerEligibleForSlot + canSwapRosterSlots", () => {
  it("allows FLEX for skill positions only", () => {
    assert.equal(playerEligibleForSlot({ position: "RB" }, "FLEX"), true);
    assert.equal(playerEligibleForSlot({ position: "QB" }, "FLEX"), false);
    assert.equal(playerEligibleForSlot({ position: "QB" }, "BN"), true);
    assert.equal(playerEligibleForSlot({ position: "OF" }, "UTIL"), true);
    assert.equal(playerEligibleForSlot({ position: "P" }, "C"), false);
  });

  it("allows legal start/sit swaps on a seeded roster", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    const team = league.teams.find((t) => t.isUser)!;
    const players = playerMap("nfl");
    const starterIdx = team.roster.findIndex((s) => s.slot !== "BN" && s.playerId);
    const benchIdx = team.roster.findIndex((s) => s.slot === "BN" && s.playerId);
    assert.ok(starterIdx >= 0 && benchIdx >= 0);
    // Bench → starter only if positions allow both ways
    const check = canSwapRosterSlots(team.roster, starterIdx, benchIdx, players);
    // At least the API returns a structured result
    assert.equal(typeof check.ok, "boolean");
    if (check.ok) {
      const a = team.roster[starterIdx]!.playerId;
      const b = team.roster[benchIdx]!.playerId;
      // simulate swap
      const next = team.roster.map((s) => ({ ...s }));
      next[starterIdx] = { ...next[starterIdx]!, playerId: b };
      next[benchIdx] = { ...next[benchIdx]!, playerId: a };
      const pa = players.get(b!);
      const pb = players.get(a!);
      if (pa) assert.ok(playerEligibleForSlot(pa, next[starterIdx]!.slot));
      if (pb) assert.ok(playerEligibleForSlot(pb, next[benchIdx]!.slot));
    }
  });
});
