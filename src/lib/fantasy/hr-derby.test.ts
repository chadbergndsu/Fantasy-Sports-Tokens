import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  bothSidesReady,
  createHrDerby,
  hrHitterPool,
  joinHrDerby,
  lockAndScoreWeek,
  setSidePicks,
  simPlayerHomeRuns,
  toggleHitterPick,
} from "./hr-derby";

describe("hr hitter pool", () => {
  it("has hitters and no pitchers", () => {
    const pool = hrHitterPool();
    assert.ok(pool.length >= 80);
    assert.ok(pool.every((p) => p.position !== "P"));
  });
});

describe("simPlayerHomeRuns", () => {
  it("is deterministic", () => {
    const a = simPlayerHomeRuns("m2", 3, 24);
    const b = simPlayerHomeRuns("m2", 3, 24);
    assert.equal(a, b);
    assert.ok(a >= 0 && a <= 4);
  });
});

describe("hr derby flow", () => {
  it("lets chad and john pick 3 and scores the week", () => {
    let s = createHrDerby();
    s = joinHrDerby(s, "chad", "Chad");
    s = joinHrDerby(s, "john", "John");
    const pool = hrHitterPool();
    const chad = pool.slice(0, 3).map((p) => p.id);
    const john = pool.slice(3, 6).map((p) => p.id);
    s = setSidePicks(s, "chad", 1, chad);
    s = setSidePicks(s, "john", 1, john);
    assert.equal(bothSidesReady(s, 1), true);
    s = lockAndScoreWeek(s, 1);
    const r = s.resultsByWeek[1]!;
    assert.equal(r.locked, true);
    assert.ok(r.chadTotal >= 0);
    assert.ok(r.johnTotal >= 0);
    assert.equal(s.season.chadHrs + s.season.johnHrs, r.chadTotal + r.johnTotal);
  });

  it("toggle respects max 3", () => {
    let s = createHrDerby();
    const pool = hrHitterPool();
    for (let i = 0; i < 4; i++) {
      s = toggleHitterPick(s, "chad", 1, pool[i]!.id);
    }
    assert.equal(s.sides.chad.picksByWeek[1]?.length, 3);
  });
});
