import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  NFL_2026,
  lineupLockAt,
  lockCountdownBlurb,
  shouldAutoLockLineups,
} from "./season";
import { buildDraftBoard, draftBoardByRound } from "./draft-board";
import { createLeague } from "./seed";
import { emptyDraft } from "./draft-live";

describe("lineup lock window", () => {
  it("locks after Sunday lock hour in week 1", () => {
    const lock = lineupLockAt(NFL_2026, 1);
    assert.equal(lock.getUTCDay(), NFL_2026.weeklyLockUtcDow);
    assert.equal(lock.getUTCHours(), NFL_2026.weeklyLockUtcHour);
    const before = new Date(lock.getTime() - 60_000);
    const after = new Date(lock.getTime() + 60_000);
    assert.equal(shouldAutoLockLineups("nfl", 1, before), false);
    assert.equal(shouldAutoLockLineups("nfl", 1, after), true);
  });

  it("does not lock before season kickoff", () => {
    const early = new Date(Date.UTC(2026, 7, 1));
    assert.equal(shouldAutoLockLineups("nfl", 1, early), false);
  });

  it("countdown blurb is readable", () => {
    const early = new Date(Date.UTC(2026, 7, 1));
    assert.match(lockCountdownBlurb("nfl", 1, early), /Locks/);
  });
});

describe("draft board", () => {
  it("builds snake preview for idle preseason", () => {
    const league = createLeague("nfl", true, { mode: "preseason" });
    const draft = emptyDraft(
      league.teams.map((t) => t.id),
      league.teams[0]!.roster.length,
    );
    const cells = buildDraftBoard(league.teams, draft);
    assert.equal(cells.length, draft.pickQueue.length);
    assert.equal(cells[0]!.round, 1);
    assert.equal(cells[0]!.pickInRound, 1);
    const rounds = draftBoardByRound(cells);
    assert.ok(rounds.length >= 10);
    assert.equal(rounds[0]!.length, 10);
  });
});
