import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { placeToRankTier } from "./rank-icons";
import { computeStandings, simPlayerPoints } from "./logic";
import { createLeague } from "./seed";
import { isSportId } from "./sports";

describe("placeToRankTier trophy ladder", () => {
  it("maps places to tiers", () => {
    assert.equal(placeToRankTier(1), "crown");
    assert.equal(placeToRankTier(2), "silver");
    assert.equal(placeToRankTier(3), "bronze");
    assert.equal(placeToRankTier(5), "jersey");
    assert.equal(placeToRankTier(8), "scrappy");
    assert.equal(placeToRankTier(10), "lantern");
  });
});

describe("simPlayerPoints", () => {
  it("is deterministic for same inputs", () => {
    const a = simPlayerPoints(20, 3, "n1");
    const b = simPlayerPoints(20, 3, "n1");
    assert.equal(a, b);
    assert.ok(a > 0);
  });
});

describe("createLeague preseason (default football)", () => {
  for (const sport of ["nfl", "cfb"] as const) {
    it(`seeds ${sport} undrafted Week 1 for 2026`, () => {
      const league = createLeague(sport, true);
      assert.equal(league.teams.length, 10);
      assert.equal(league.joined, true);
      assert.equal(league.currentWeek, 1);
      assert.equal(league.seasonYear, 2026);
      assert.equal(league.phase, "preseason");
      assert.equal(league.draft.status, "idle");
      assert.equal(league.draft.picks.length, 0);
      const emptySlots = league.teams.flatMap((t) =>
        t.roster.filter((s) => s.playerId),
      );
      assert.equal(emptySlots.length, 0);
      assert.ok(league.freeAgents.length >= 180);
      const standings = computeStandings(league);
      assert.equal(standings.length, 10);
      const totalWins = league.teams.reduce((s, t) => s + t.wins, 0);
      assert.equal(totalWins, 0);
    });
  }
});

describe("createLeague midseason-demo", () => {
  for (const sport of ["nfl", "cfb"] as const) {
    it(`can load ${sport} mid-season feature demo`, () => {
      const league = createLeague(sport, true, { mode: "midseason-demo" });
      assert.equal(league.phase, "regular");
      assert.equal(league.draft.status, "complete");
      assert.ok(league.currentWeek > 1);
      const standings = computeStandings(league);
      assert.equal(standings[0]!.rankTier, "crown");
      const totalWins = league.teams.reduce((s, t) => s + t.wins, 0);
      assert.ok(totalWins > 0);
      for (const team of league.teams) {
        const filled = team.roster.filter((s) => s.playerId).length;
        assert.equal(filled, team.roster.length);
      }
    });
  }
});

describe("createLeague mlb shell", () => {
  it("seeds mlb shell (HR league uses hrDerby, week 1)", () => {
    const league = createLeague("mlb", true);
    assert.equal(league.teams.length, 10);
    assert.equal(league.code, "BEACON-HR");
    assert.equal(league.currentWeek, 1);
  });
});

describe("isSportId", () => {
  it("validates sports", () => {
    assert.equal(isSportId("nfl"), true);
    assert.equal(isSportId("xyz"), false);
  });
});

describe("deep player universes", () => {
  for (const sport of ["nfl", "cfb", "mlb"] as const) {
    it(`${sport} has 180+ named players`, async () => {
      const { allPlayers, createLeague, SLOT_TEMPLATES } = await import("./seed");
      const pool = allPlayers(sport);
      const named = pool.filter((p) => !p.id.includes("-fill-"));
      assert.ok(named.length >= 180, `${sport}: expected 180+ named, got ${named.length}`);
      const ids = new Set(named.map((p) => p.id));
      assert.equal(ids.size, named.length, `${sport}: player ids must be unique`);
      const league = createLeague(sport, true, {
        mode: sport === "mlb" ? "midseason-demo" : "midseason-demo",
      });
      for (const team of league.teams) {
        assert.equal(team.roster.length, SLOT_TEMPLATES[sport].length);
        const filled = team.roster.filter((s) => s.playerId).length;
        assert.equal(
          filled,
          SLOT_TEMPLATES[sport].length,
          `${team.name} should be fully filled in midseason demo`,
        );
      }
      assert.ok(league.freeAgents.length >= 40);
    });
  }
});
