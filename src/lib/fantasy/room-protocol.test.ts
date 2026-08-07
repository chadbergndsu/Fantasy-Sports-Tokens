import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decodeRoomMessage,
  encodeRoomMessage,
  isSportRoomId,
  makeRoomId,
  parseRoomSport,
} from "./room-protocol";
import { footballSeasonReady } from "./ready";
import { createLeague } from "./seed";
import { hashCommishPin, verifyCommishPin } from "./commish";

describe("room protocol", () => {
  it("makes and parses room ids", () => {
    const id = makeRoomId("nfl", "a7k2");
    assert.equal(id, "nfl-a7k2");
    assert.equal(isSportRoomId(id), true);
    assert.equal(parseRoomSport(id), "nfl");
    assert.equal(isSportRoomId("nope"), false);
  });

  it("round-trips messages", () => {
    const raw = encodeRoomMessage({ type: "hello", name: "Chad" });
    const msg = decodeRoomMessage(raw);
    assert.ok(msg);
    assert.equal(msg?.type, "hello");
  });
});

describe("season ready checklist", () => {
  it("scores preseason league low until draft", () => {
    const league = createLeague("nfl", true, { mode: "preseason" });
    const beforeKick = new Date(Date.UTC(2026, 7, 20));
    const r = footballSeasonReady(league, beforeKick);
    assert.ok(r.score < 100);
    assert.equal(r.items.find((i) => i.id === "joined")?.done, true);
    assert.equal(r.items.find((i) => i.id === "draft")?.done, false);
  });

  it("marks draft done after midseason demo", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    const r = footballSeasonReady(league, new Date(Date.UTC(2026, 8, 20)));
    assert.equal(r.items.find((i) => i.id === "draft")?.done, true);
  });
});

describe("commish pin", () => {
  it("hashes and verifies", () => {
    const h = hashCommishPin("1234");
    assert.ok(h.length > 4);
    assert.equal(verifyCommishPin("1234", h), true);
    assert.equal(verifyCommishPin("9999", h), false);
  });
});
