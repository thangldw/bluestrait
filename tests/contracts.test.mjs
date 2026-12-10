import assert from "node:assert/strict";
import test from "node:test";
import { ALL_DONE_XP, CONTRACT_XP, applyRun, cleanContracts, contractsFor } from "../src/game/contracts.js";
import { cleanLogbook, logRun } from "../src/game/logbook.js";
import { foldEvents, newRun } from "../src/game/progress.js";

test("each day has three distinct contracts, the same for everyone, and other days differ", () => {
  const a = contractsFor("2026-12-11");
  assert.equal(a.length, 3); assert.equal(new Set(a.map((c) => c.stat)).size, 3);
  assert.deepEqual(contractsFor("2026-12-11"), a);
  assert.ok(["2026-12-12", "2026-12-13", "2026-12-14"].some((d) => contractsFor(d).map((c) => c.id).join() !== a.map((c) => c.id).join()));
});

test("contracts fill across runs, pay XP once each, and pay the bonus once when all three are done", () => {
  const day = "2026-12-11", list = contractsFor(day), big = Object.fromEntries(list.map((c) => [c.stat, c.goal]));
  const half = Object.fromEntries(list.map((c) => [c.stat, Math.ceil(c.goal / 2)]));
  let r = applyRun(null, day, half); assert.equal(r.completed.length, list.filter((c) => Math.ceil(c.goal / 2) >= c.goal).length);
  r = applyRun(r.record, day, big); assert.equal(r.record.done.length, 3); assert.ok(r.bonus);
  assert.equal(r.xp, (3 - (list.filter((c) => Math.ceil(c.goal / 2) >= c.goal).length)) * CONTRACT_XP + ALL_DONE_XP);
  const again = applyRun(r.record, day, big); assert.equal(again.xp, 0); assert.equal(again.completed.length, 0);
  assert.deepEqual(cleanContracts(r.record, "2026-12-12"), { day: "2026-12-12", progress: {}, done: [], bonus: false });
});

test("runs record the aircraft shot down; the logbook adds the flown and downed types once", () => {
  const run = newRun(5); foldEvents(run, [{ type: "kill", aircraft: 6 }, { type: "kill", aircraft: 6, bomber: true }, { type: "kill", aircraft: null, ground: true }, { type: "won", stars: 3 }]);
  assert.deepEqual(run.types, [6]); assert.equal(run.bombers, 1); assert.equal(run.wins, 1); assert.equal(run.threeStars, 1);
  const a = logRun([], run, 4); assert.deepEqual(a.list, [4, 6]); assert.deepEqual(a.added, [4, 6]);
  assert.deepEqual(logRun(a.list, run, 4).added, []);
  assert.deepEqual(cleanLogbook([3, 3, -1, 999, "x", 1]), [1, 3]);
});
