import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addFamilyMember,
  advanceFamilyWeek,
  createFamilyPick,
  familyPlayerPool,
  FAMILY_MIN_READY_TO_LOCK,
  lockFamilyWeek,
  seasonStandings,
  setActiveMember,
  setPlayerPick,
  setTeamPick,
  startFamilyLeague,
  weekPick,
  weekStatus,
} from "./family-picks";
import { NFL_TEAMS, weekSlate } from "./nfl-slate";

describe("nfl slate", () => {
  it("has 32 unique teams and 16 games every week", () => {
    assert.equal(NFL_TEAMS.length, 32);
    const ids = new Set(NFL_TEAMS.map((t) => t.id));
    assert.equal(ids.size, 32);
    for (const week of [1, 2, 7, 18]) {
      const games = weekSlate(week);
      assert.equal(games.length, 16);
      const playing = games.flatMap((g) => [g.home, g.away]);
      assert.equal(new Set(playing).size, 32);
    }
  });
});

describe("family player pool", () => {
  it("is skill positions only", () => {
    const pool = familyPlayerPool();
    assert.ok(pool.length >= 80);
    assert.ok(pool.every((p) => ["QB", "RB", "WR", "TE"].includes(p.position)));
    assert.ok(pool.every((p) => !p.id.includes("-fill-")));
  });
});

describe("family pick league flow", () => {
  it("starts with one member and needs two ready picks to lock", () => {
    let s = startFamilyLeague(createFamilyPick(), "Chad");
    assert.equal(s.joined, true);
    assert.equal(s.members.length, 1);
    assert.equal(s.members[0]!.displayName, "Chad");

    const added = addFamilyMember(s, "Kiddo");
    assert.equal(added.error, undefined);
    s = added.state;
    assert.equal(s.members.length, 2);

    const week = s.currentWeek;
    const slate = weekSlate(week);
    const pool = familyPlayerPool();
    const chad = s.members[0]!;
    const kid = s.members[1]!;

    s = setActiveMember(s, chad.id);
    s = setTeamPick(s, week, slate[0]!.home);
    s = setPlayerPick(s, week, pool[0]!.id);
    assert.equal(weekPick(s.members[0]!, week).teamId, slate[0]!.home);
    assert.equal(weekStatus(s, week).canLock, false);

    s = setActiveMember(s, kid.id);
    s = setTeamPick(s, week, slate[1]!.away);
    s = setPlayerPick(s, week, pool[1]!.id);
    assert.equal(weekStatus(s, week).readyCount, FAMILY_MIN_READY_TO_LOCK);
    assert.equal(weekStatus(s, week).canLock, true);

    s = lockFamilyWeek(s, week);
    const result = s.resultsByWeek[week]!;
    assert.equal(result.locked, true);
    assert.ok(result.winnerIds.length >= 1);
    const chadScore = result.scores[chad.id]!;
    const kidScore = result.scores[kid.id]!;
    assert.ok(chadScore.total >= 0);
    assert.ok(kidScore.total >= 0);
    assert.ok(["win", "tie", "loss"].includes(chadScore.teamOutcome));

    const standings = seasonStandings(s);
    assert.equal(standings.length, 2);
    assert.equal(
      standings[0]!.totalPoints + standings[1]!.totalPoints,
      Math.round((chadScore.total + kidScore.total) * 10) / 10,
    );
    assert.ok(standings.some((row) => row.weekWins >= 1));
  });

  it("toggles the same team/player off and blocks lock edits", () => {
    let s = startFamilyLeague(createFamilyPick(), "Chad");
    s = addFamilyMember(s, "Pat").state;
    const week = s.currentWeek;
    const team = weekSlate(week)[0]!.home;
    const player = familyPlayerPool()[0]!.id;
    s = setActiveMember(s, s.members[0]!.id);
    s = setTeamPick(s, week, team);
    s = setTeamPick(s, week, team);
    assert.equal(weekPick(s.members[0]!, week).teamId, null);
    s = setTeamPick(s, week, team);
    s = setPlayerPick(s, week, player);
    s = setPlayerPick(s, week, player);
    assert.equal(weekPick(s.members[0]!, week).playerId, null);

    s = setPlayerPick(s, week, player);
    s = setActiveMember(s, s.members[1]!.id);
    s = setTeamPick(s, week, weekSlate(week)[2]!.away);
    s = setPlayerPick(s, week, familyPlayerPool()[2]!.id);
    s = lockFamilyWeek(s, week);
    const before = weekPick(s.members[0]!, week);
    s = setActiveMember(s, s.members[0]!.id);
    s = setTeamPick(s, week, weekSlate(week)[3]!.home);
    assert.deepEqual(weekPick(s.members[0]!, week), before);
  });

  it("will not advance while two are ready but unlocked", () => {
    let s = startFamilyLeague(createFamilyPick(), "A");
    s = addFamilyMember(s, "B").state;
    const week = s.currentWeek;
    const slate = weekSlate(week);
    const pool = familyPlayerPool();
    s = setActiveMember(s, s.members[0]!.id);
    s = setTeamPick(s, week, slate[0]!.home);
    s = setPlayerPick(s, week, pool[0]!.id);
    s = setActiveMember(s, s.members[1]!.id);
    s = setTeamPick(s, week, slate[1]!.home);
    s = setPlayerPick(s, week, pool[1]!.id);
    const blocked = advanceFamilyWeek(s);
    assert.equal(blocked.currentWeek, week);
    s = lockFamilyWeek(s, week);
    s = advanceFamilyWeek(s);
    assert.equal(s.currentWeek, week + 1);
  });

  it("rejects blank names and caps the roster", () => {
    let s = startFamilyLeague(createFamilyPick(), "Chad");
    assert.equal(addFamilyMember(s, "   ").error, "Need a name");
    for (let i = 0; i < 20; i++) {
      const res = addFamilyMember(s, `P${i}`);
      s = res.state;
    }
    assert.equal(s.members.length, 12);
    assert.ok(addFamilyMember(s, "Extra").error);
  });
});
