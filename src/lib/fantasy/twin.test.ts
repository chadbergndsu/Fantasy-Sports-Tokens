import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createHrDerby,
  hrHitterPool,
  joinHrDerby,
  lockAndScoreWeek,
  setSidePicks,
} from "./hr-derby";
import { createLeague } from "./seed";
import {
  buildBeaconTwin,
  buildHrTwin,
  buildSportTwin,
  clamp01,
  hrTowerHeight,
  padsFromLeague,
  weekBombScale,
} from "./twin";

describe("twin math", () => {
  it("clamp01 bounds NaN and out-of-range", () => {
    assert.equal(clamp01(-1), 0);
    assert.equal(clamp01(2), 1);
    assert.equal(clamp01(0.4), 0.4);
    assert.equal(clamp01(Number.NaN), 0);
  });

  it("hrTowerHeight scales within world bounds", () => {
    assert.equal(hrTowerHeight(0), 1.2);
    assert.ok(hrTowerHeight(18) > 1.2);
    assert.equal(hrTowerHeight(999), 6);
  });

  it("weekBombScale saturates", () => {
    assert.equal(weekBombScale(0), 0);
    assert.equal(weekBombScale(12), 1);
    assert.equal(weekBombScale(100), 1);
  });
});

describe("buildHrTwin", () => {
  it("mirrors empty lobby", () => {
    const twin = buildHrTwin(createHrDerby());
    assert.equal(twin.focus, "hr");
    assert.equal(twin.sides.length, 2);
    assert.equal(twin.leaderId, null);
    assert.equal(twin.locked, false);
    assert.ok(twin.beaconIntensity > 0);
    assert.equal(twin.pads.length, 0);
  });

  it("marks ready when both sides pick 3 and reflects season after lock", () => {
    let hr = createHrDerby();
    hr = joinHrDerby(hr, "chad", "Chad");
    hr = joinHrDerby(hr, "john", "John");
    const pool = hrHitterPool();
    hr = setSidePicks(
      hr,
      "chad",
      1,
      pool.slice(0, 3).map((p) => p.id),
    );
    hr = setSidePicks(
      hr,
      "john",
      1,
      pool.slice(3, 6).map((p) => p.id),
    );
    const before = buildHrTwin(hr);
    assert.ok(before.sides.every((s) => s.ready));

    hr = lockAndScoreWeek(hr, 1);
    const twin = buildHrTwin(hr);
    assert.equal(twin.locked, true);
    assert.ok(twin.sides[0]!.seasonHrs + twin.sides[1]!.seasonHrs >= 0);
    assert.ok(
      twin.leaderId === "chad" ||
        twin.leaderId === "john" ||
        twin.leaderId === "tie",
    );
  });
});
describe("sport pads twin", () => {
  it("builds pads from standings with strength 0–1", () => {
    const league = createLeague("nfl", false, { mode: "midseason-demo" });
    const pads = padsFromLeague(league);
    assert.ok(pads.length >= 8);
    assert.equal(pads[0]!.place, 1);
    for (const p of pads) {
      assert.ok(p.strength >= 0 && p.strength <= 1);
    }
    const twin = buildSportTwin("nfl", league, "NFL");
    assert.equal(twin.focus, "nfl");
    assert.equal(twin.pads.length, pads.length);
  });
});

describe("buildBeaconTwin", () => {
  it("routes hr focus to HR twin", () => {
    const twin = buildBeaconTwin({
      focus: "hr",
      hr: createHrDerby(),
      leagues: {},
      sportLabels: {},
    });
    assert.equal(twin.focus, "hr");
    assert.equal(twin.title, "Home Run Twin");
  });

  it("handles missing sport league gracefully", () => {
    const twin = buildBeaconTwin({
      focus: "cfb",
      hr: createHrDerby(),
      leagues: {},
      sportLabels: { cfb: "College Football" },
    });
    assert.equal(twin.sourceLabel, "Empty");
    assert.equal(twin.pads.length, 0);
  });
});
