import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createLeague } from "./seed";
import {
  computeLeagueInsights,
  eloExpected,
  eloUpdate,
  pythagoreanWins,
} from "./insights";
import { parseMlbSchedule } from "./mlb-live";

describe("pythagoreanWins", () => {
  it("favors high PF / low PA", () => {
    const strong = pythagoreanWins(1200, 900, 10);
    const weak = pythagoreanWins(900, 1200, 10);
    assert.ok(strong > weak);
    assert.ok(strong > 5);
    assert.ok(weak < 5);
  });
});

describe("elo", () => {
  it("updates toward the winner", () => {
    const e = eloExpected(1500, 1500);
    assert.ok(Math.abs(e - 0.5) < 0.01);
    const up = eloUpdate(1500, 0.5, 1);
    const down = eloUpdate(1500, 0.5, 0);
    assert.ok(up > 1500);
    assert.ok(down < 1500);
  });
});

describe("computeLeagueInsights", () => {
  it("returns rows + headlines for mid-season MLB", () => {
    const league = createLeague("mlb", true);
    const ins = computeLeagueInsights(league);
    assert.equal(ins.teams.length, 10);
    assert.ok(ins.headlines.length >= 1);
    assert.ok(ins.teams.every((t) => t.elo > 1000));
    const user = ins.teams.find((t) => t.isUser);
    assert.ok(user);
    assert.ok(["lucky", "fair", "unlucky"].includes(user!.luckLabel));
  });
});

describe("parseMlbSchedule", () => {
  it("maps statsapi-shaped JSON", () => {
    const slate = parseMlbSchedule(
      {
        dates: [
          {
            date: "2026-08-03",
            games: [
              {
                gamePk: 1,
                gameDate: "2026-08-03T23:00:00Z",
                status: { detailedState: "In Progress", abstractGameState: "Live" },
                teams: {
                  away: { team: { name: "New York Yankees" }, score: 3 },
                  home: { team: { name: "Boston Red Sox" }, score: 2 },
                },
                linescore: { currentInningOrdinal: "7th", inningState: "Top" },
              },
            ],
          },
        ],
      },
      "2026-08-03",
    );
    assert.equal(slate.games.length, 1);
    assert.equal(slate.games[0]!.awayName, "New York Yankees");
    assert.equal(slate.games[0]!.inning, "Top 7th");
  });
});
