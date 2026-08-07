import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hrHitterPool } from "./hr-derby";
import {
  decodeHrPicks,
  encodeHrPicks,
  HR_SHARE_PREFIX,
  hrShareUrl,
  parseHrCodeFromString,
} from "./hr-share";

const pool = hrHitterPool().map((p) => p.id);
const [p1, p2, p3, p4] = pool as [string, string, string, string];

describe("encodeHrPicks / decodeHrPicks", () => {
  it("round-trips week, side, name, and picks", () => {
    const code = encodeHrPicks({ week: 3, side: "john", name: "John", picks: [p1, p2, p3] });
    assert.ok(code.startsWith(HR_SHARE_PREFIX));
    const payload = decodeHrPicks(code);
    assert.ok(payload);
    assert.equal(payload.week, 3);
    assert.equal(payload.side, "john");
    assert.equal(payload.name, "John");
    assert.deepEqual(payload.picks, [p1, p2, p3]);
  });

  it("dedupes and caps picks at 3", () => {
    const code = encodeHrPicks({
      week: 1,
      side: "chad",
      name: "Chad",
      picks: [p1, p1, p2, p3, p4],
    });
    const payload = decodeHrPicks(code)!;
    assert.deepEqual(payload.picks, [p1, p2, p3]);
  });

  it("drops unknown/invalid hitter ids on decode", () => {
    const code = encodeHrPicks({
      week: 1,
      side: "chad",
      name: "Chad",
      picks: [p1, "not-a-real-player", "'; DROP TABLE --", p2],
    });
    const payload = decodeHrPicks(code)!;
    assert.deepEqual(payload.picks, [p1, p2]);
  });

  it("clamps week into the valid range", () => {
    assert.equal(decodeHrPicks(encodeHrPicks({ week: 999, side: "chad", name: "C", picks: [p1] }))!.week <= 12, true);
    assert.equal(decodeHrPicks(encodeHrPicks({ week: -5, side: "chad", name: "C", picks: [p1] }))!.week, 1);
  });

  it("falls back to a default name when blank and clamps long names", () => {
    assert.equal(decodeHrPicks(encodeHrPicks({ week: 1, side: "john", name: "   ", picks: [p1] }))!.name, "John");
    const long = "x".repeat(60);
    assert.ok(decodeHrPicks(encodeHrPicks({ week: 1, side: "chad", name: long, picks: [p1] }))!.name.length <= 24);
  });
});

describe("decodeHrPicks rejects bad input", () => {
  it("returns null for garbage, empty, and wrong-prefix strings", () => {
    assert.equal(decodeHrPicks(""), null);
    assert.equal(decodeHrPicks("hello world"), null);
    assert.equal(decodeHrPicks("nope_" + "abc"), null);
    assert.equal(decodeHrPicks(HR_SHARE_PREFIX + "@@@not-base64@@@"), null);
  });

  it("rejects a payload with an unknown version", () => {
    // v=9 is not the supported version → null
    const bytes = new TextEncoder().encode(JSON.stringify([9, 1, "chad", "Chad", [p1]]));
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    const body = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    assert.equal(decodeHrPicks(HR_SHARE_PREFIX + body), null);
  });
});

describe("parseHrCodeFromString", () => {
  it("extracts a code embedded in a full share URL", () => {
    const code = encodeHrPicks({ week: 2, side: "chad", name: "Chad", picks: [p1, p2, p3] });
    const url = hrShareUrl("https://lighthouse-fantasy.vercel.app", code);
    const payload = decodeHrPicks(url);
    assert.ok(payload);
    assert.equal(payload.side, "chad");
    assert.equal(payload.week, 2);
    assert.deepEqual(payload.picks, [p1, p2, p3]);
  });

  it("returns the body for a bare prefixed code and null otherwise", () => {
    assert.ok(parseHrCodeFromString(HR_SHARE_PREFIX + "abcd"));
    assert.equal(parseHrCodeFromString("just text"), null);
  });
});

describe("hrShareUrl", () => {
  it("builds a /play/mlb deep link and tolerates a trailing slash origin", () => {
    const code = encodeHrPicks({ week: 1, side: "john", name: "John", picks: [p1] });
    const url = hrShareUrl("https://example.com/", code);
    assert.ok(url.startsWith("https://example.com/play/mlb?hr="));
    assert.ok(!url.includes("com//play"));
  });
});
