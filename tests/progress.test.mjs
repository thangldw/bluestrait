import assert from "node:assert/strict";
import test from "node:test";
import { cleanProfile, earnedMedals, foldEvents, MEDALS, newRun, rankFor, RANKS, xpForScore } from "../src/game/progress.js";

test("folding events counts kills by kind, streaks, pickups and clean waves", () => {
  const run = newRun(-1);
  assert.equal(foldEvents(run, [{ type: "wave", wave: 1 }, { type: "kill", ace: true }]), "");
  assert.equal(foldEvents(run, [{ type: "kill", byMissile: true }]), "DOUBLE KILL");
  assert.equal(foldEvents(run, [{ type: "kill", ground: true }]), "TRIPLE KILL");
  foldEvents(run, [{ type: "pickup", kind: "repair" }, { type: "clear" }]);
  assert.deepEqual([run.kills, run.aces, run.ships, run.missileKills, run.maxStreak, run.pickups, run.cleanWaves], [3, 1, 1, 1, 3, 1, 1]);
  foldEvents(run, [{ type: "wave", wave: 2 }, { type: "hurt" }, { type: "kill" }, { type: "clear" }]);
  assert.equal(run.streak, 1); assert.equal(run.cleanWaves, 1); assert.equal(run.wave, 2);
});

test("medals are earned once and only from what the run did", () => {
  const run = newRun(0); foldEvents(run, [{ type: "wave", wave: 1 }, { type: "kill", boss: true }, { type: "won", stars: 3 }]);
  const got = earnedMedals(run, []);
  assert.ok(got.includes("first-blood") && got.includes("flagship") && got.includes("three-stars") && got.includes("clean-wave"));
  assert.ok(!got.includes("survivor") && !got.includes("sinker"));
  assert.deepEqual(earnedMedals(run, got), []);
  const surv = { ...newRun(-1), wave: 10 }; assert.ok(earnedMedals(surv, []).includes("survivor"));
  assert.equal(new Set(MEDALS.map((m) => m.id)).size, MEDALS.length);
});

test("rank thresholds, progress and XP", () => {
  assert.equal(rankFor(0).name, "Cadet"); assert.equal(rankFor(499).name, "Cadet"); assert.equal(rankFor(500).name, "Wingman");
  assert.equal(rankFor(1000).progress, 0.5);
  const top = rankFor(RANKS.at(-1).xp + 5); assert.equal(top.next, null); assert.equal(top.progress, 1);
  assert.equal(xpForScore(1234), 123); assert.equal(xpForScore(-5), 0);
});

test("stored profiles are sanitised", () => {
  assert.deepEqual(cleanProfile({ xp: "250.7", medals: ["ace-down", "ace-down", "bogus", 3] }), { xp: 250, medals: ["ace-down"] });
  assert.deepEqual(cleanProfile(null), { xp: 0, medals: [] });
  assert.deepEqual(cleanProfile({ xp: -1, medals: "x" }), { xp: 0, medals: [] });
});
