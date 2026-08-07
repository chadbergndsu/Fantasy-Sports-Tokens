import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSnakeQueue,
  cpuPickPlayer,
  assignPlayerToRoster,
} from "./draft-live";
import { createLeague } from "./seed";
import { winningBid, canBid } from "./tokens";
import { BEACON_TOKEN_START } from "./types";
import type { Player, Team } from "./types";

describe("snake draft queue", () => {
  it("reverses every other round", () => {
    const q = buildSnakeQueue(["a", "b", "c"], 2);
    assert.deepEqual(q, ["a", "b", "c", "c", "b", "a"]);
  });
});

describe("cpuPickPlayer", () => {
  it("prefers needed position then projection", () => {
    const available: Player[] = [
      { id: "1", name: "QB A", team: "X", position: "QB", sport: "nfl", projection: 10 },
      { id: "2", name: "RB A", team: "Y", position: "RB", sport: "nfl", projection: 20 },
    ];
    const roster: Team["roster"] = [
      { slot: "QB", playerId: null },
      { slot: "RB", playerId: null },
      { slot: "BN", playerId: null },
    ];
    const pick = cpuPickPlayer(available, roster);
    assert.equal(pick?.position, "QB");
  });
});

describe("assignPlayerToRoster", () => {
  it("fills matching slot", () => {
    const roster: Team["roster"] = [
      { slot: "QB", playerId: null },
      { slot: "BN", playerId: null },
    ];
    const p: Player = {
      id: "q1",
      name: "Q",
      team: "Z",
      position: "QB",
      sport: "nfl",
      projection: 15,
    };
    const next = assignPlayerToRoster(roster, p);
    assert.equal(next[0]?.playerId, "q1");
  });
});

describe("draft archive from seed", () => {
  it("marks draft complete with picks", () => {
    const league = createLeague("nfl", true, { mode: "midseason-demo" });
    assert.equal(league.draft.status, "complete");
    assert.ok(league.draft.picks.length > 0);
    assert.equal(league.teams[0]?.beaconTokens, BEACON_TOKEN_START);
  });
});

describe("beacon tokens", () => {
  it("highest bid wins", () => {
    const w = winningBid([
      { id: "1", playerId: "p", teamId: "a", amount: 5, at: "2026-01-01T00:00:00Z" },
      { id: "2", playerId: "p", teamId: "b", amount: 12, at: "2026-01-01T00:01:00Z" },
    ]);
    assert.equal(w?.teamId, "b");
  });

  it("rejects overspend", () => {
    const team = createLeague("nfl", true, { mode: "midseason-demo" }).teams.find((t) => t.isUser)!;
    const r = canBid(team, BEACON_TOKEN_START + 1, 0);
    assert.equal(r.ok, false);
  });
});
