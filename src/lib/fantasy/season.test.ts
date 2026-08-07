import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CFB_2026,
  NFL_2026,
  calendarPhase,
  daysUntilKickoff,
  kickoffBlurb,
  weekForDate,
} from "./season";
import {
  dstPointsAllowedScore,
  scorePpr,
} from "./scoring";

describe("NFL 2026 calendar", () => {
  it("is Week 1 before kickoff", () => {
    const before = new Date(Date.UTC(2026, 8, 1));
    assert.equal(weekForDate(NFL_2026, before), 1);
    assert.equal(calendarPhase(NFL_2026, before), "preseason");
    assert.ok(daysUntilKickoff(NFL_2026, before) > 0);
  });

  it("maps kickoff day to Week 1", () => {
    const kick = new Date(NFL_2026.week1StartUtc);
    assert.equal(weekForDate(NFL_2026, kick), 1);
    assert.equal(calendarPhase(NFL_2026, kick), "regular");
  });

  it("advances weeks weekly", () => {
    const w2 = new Date(NFL_2026.week1StartUtc + 7 * 24 * 60 * 60 * 1000);
    assert.equal(weekForDate(NFL_2026, w2), 2);
  });

  it("clamps at totalWeeks and marks playoffs", () => {
    const late = new Date(NFL_2026.week1StartUtc + 20 * 7 * 24 * 60 * 60 * 1000);
    assert.equal(weekForDate(NFL_2026, late), 17);
    assert.equal(calendarPhase(NFL_2026, late), "playoffs");
  });

  it("kickoffBlurb is readable", () => {
    const blurb = kickoffBlurb("nfl", new Date(Date.UTC(2026, 7, 7)));
    assert.match(blurb, /until Week 1/);
  });
});

describe("CFB 2026 calendar", () => {
  it("preseason before Aug 29", () => {
    assert.equal(
      calendarPhase(CFB_2026, new Date(Date.UTC(2026, 7, 20))),
      "preseason",
    );
  });
});

describe("PPR scoring", () => {
  it("scores a WR PPR line", () => {
    // 6 rec, 80 yds, 1 TD = 6 + 8 + 6 = 20
    assert.equal(
      scorePpr({ receptions: 6, recYds: 80, recTd: 1 }),
      20,
    );
  });

  it("scores QB with INT penalty", () => {
    // 250 yds = 10, 2 TD = 8, 1 INT = -2 → 16
    assert.equal(
      scorePpr({ passYds: 250, passTd: 2, passInt: 1 }),
      16,
    );
  });

  it("DST points-allowed bands", () => {
    assert.equal(dstPointsAllowedScore(0), 10);
    assert.equal(dstPointsAllowedScore(10), 4);
    assert.equal(dstPointsAllowedScore(40), -4);
  });
});
