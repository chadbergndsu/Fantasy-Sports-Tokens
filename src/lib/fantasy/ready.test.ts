import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  countNamedManagers,
  footballSeasonReady,
  isCustomManagerName,
} from "./ready";
import { createLeague } from "./seed";
import {
  emptyDraft,
  isHumanDraftSeat,
  normalizeDraft,
} from "./draft-live";

describe("ready checklist honesty", () => {
  it("does not count seed demo owner names as customized", () => {
    assert.equal(isCustomManagerName("Pastor Mike"), false);
    assert.equal(isCustomManagerName("You"), false);
    assert.equal(isCustomManagerName("Manager 3"), false);
    assert.equal(isCustomManagerName("Chad Berg"), true);
    const league = createLeague("nfl", true, { mode: "preseason" });
    assert.equal(countNamedManagers(league.teams), 0);
    const ready = footballSeasonReady(league);
    assert.equal(ready.items.find((i) => i.id === "managers")?.done, false);
    assert.ok(ready.items.some((i) => i.id === "starters"));
  });

  it("marks starters done when draft complete with filled slots", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    const ready = footballSeasonReady(league);
    assert.equal(ready.items.find((i) => i.id === "draft")?.done, true);
    assert.equal(ready.items.find((i) => i.id === "starters")?.done, true);
  });
});

describe("human draft seats", () => {
  it("treats claimed seats as human even when not local isUser", () => {
    const draft = normalizeDraft({
      ...emptyDraft(["a", "b", "c"], 2),
      humanSeatIds: ["b"],
    });
    assert.equal(
      isHumanDraftSeat(draft, { id: "b", isUser: false }),
      true,
    );
    assert.equal(
      isHumanDraftSeat(draft, { id: "c", isUser: false }),
      false,
    );
    assert.equal(
      isHumanDraftSeat(draft, { id: "a", isUser: true }),
      true,
    );
  });
});
