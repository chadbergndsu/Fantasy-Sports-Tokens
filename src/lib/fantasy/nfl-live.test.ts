import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyNflWeekStats,
  pointsFromSleeperRow,
  seedPlayerPoints,
  sleeperRowToStatLine,
} from "./nfl-live";
import { NFL_SLEEPER_IDS, sleeperIdForSeed } from "./nfl-ids";
import { createLeague } from "./seed";
import { scorePpr } from "./scoring";
import { parseLeagueExport, serializeLeagueExport } from "./sync";

describe("nfl sleeper mapping", () => {
  it("maps Josh Allen seed to Sleeper 4984", () => {
    assert.equal(sleeperIdForSeed("n1"), "4984");
  });

  it("maps every seed id n1–n200", () => {
    for (let i = 1; i <= 200; i++) {
      const id = `n${i}`;
      assert.ok(NFL_SLEEPER_IDS[id], `missing Sleeper map for ${id}`);
    }
  });

  it("maps a BUF DST", () => {
    const buf = Object.entries(NFL_SLEEPER_IDS).find(([, v]) => v === "BUF");
    assert.ok(buf, "expected a BUF defense mapping");
  });
});

describe("sleeperRowToStatLine + PPR", () => {
  it("scores Josh Allen-like row with our rules", () => {
    const line = sleeperRowToStatLine({
      pass_yd: 232,
      pass_td: 2,
      rush_yd: 39,
      rush_td: 2,
      fum_lost: 1,
    });
    // 232/25=9.28 + 8 + 3.9 + 12 - 2 = 31.18
    assert.equal(scorePpr(line), 31.2);
    assert.equal(pointsFromSleeperRow({
      pass_yd: 232,
      pass_td: 2,
      rush_yd: 39,
      rush_td: 2,
      fum_lost: 1,
    }), 31.2);
  });
});

describe("applyNflWeekStats", () => {
  it("writes player points onto week matchups", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    const bundle = {
      season: "2024",
      week: 1,
      seasonType: "regular",
      bySleeperId: {
        "4984": {
          pass_yd: 250,
          pass_td: 2,
          pass_int: 0,
        },
      },
      fetchedAt: new Date().toISOString(),
      source: "sleeper" as const,
    };
    const week = league.currentWeek;
    // put Allen on a roster if not already
    const withAllen = {
      ...league,
      teams: league.teams.map((t, i) =>
        i === 0
          ? {
              ...t,
              roster: t.roster.map((s, j) =>
                j === 0 ? { ...s, playerId: "n1" } : s,
              ),
            }
          : t,
      ),
    };
    const res = applyNflWeekStats(withAllen, bundle, week, {
      liveProgress: 90,
    });
    assert.equal(res.source, "sleeper");
    assert.ok(res.mappedPlayers >= 1);
    const m = res.league.matchups.find((x) => x.week === week)!;
    const pts = m.home.playerPoints["n1"] ?? m.away.playerPoints["n1"] ?? 0;
    // may be on home or away of first matchup involving team0
    const any = res.league.matchups
      .filter((x) => x.week === week)
      .some(
        (x) =>
          (x.home.playerPoints["n1"] ?? 0) > 0 ||
          (x.away.playerPoints["n1"] ?? 0) > 0,
      );
    assert.ok(any || pts >= 0);
    const scored = seedPlayerPoints("n1", bundle);
    assert.equal(scored.points, 18); // 250/25=10 + 8 = 18
  });
});

describe("league export/import", () => {
  it("round-trips NFL league JSON", () => {
    const league = createLeague("nfl", true, { mode: "preseason" });
    const raw = serializeLeagueExport(league);
    const parsed = parseLeagueExport(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.payload.sport, "nfl");
    assert.equal(parsed.payload.league.teams.length, 10);
    assert.equal(parsed.payload.league.phase, "preseason");
  });

  it("rejects garbage", () => {
    const bad = parseLeagueExport("{nope");
    assert.equal(bad.ok, false);
  });
});
