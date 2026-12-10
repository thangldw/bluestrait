import assert from "node:assert/strict";
import test from "node:test";
import { wingmanLine, WINGMAN_KEYS } from "../src/game/wingman.js";
import { LIVERIES, liveryById, liveryUnlocked } from "../src/game/liveries.js";
import { RANKS } from "../src/game/progress.js";

const first = () => 0;

test("Pip picks the line for the most important event", () => {
  assert.equal(wingmanLine([{ type: "kill" }, { type: "won" }], {}, first), "Mission complete! Snacks on me.");
  assert.equal(wingmanLine([{ type: "wave", wave: 1 }], {}, first), "Pip here! I've got your six.");
  assert.equal(wingmanLine([{ type: "wave", wave: 3, boss: true }], {}, first), "That's the flagship! Big one, big one!");
  assert.equal(wingmanLine([{ type: "hurt" }], { hullFrac: 0.2 }, first), "Hull's hurting! Grab a repair crystal!");
  assert.equal(wingmanLine([{ type: "hurt" }], { hullFrac: 0.2, wasLow: true }, first), "");
  assert.equal(wingmanLine([{ type: "kill" }], { streak: 3 }, first), "You're on fire!");
  assert.equal(wingmanLine([{ type: "gun" }], {}, first), "");
  assert.ok(WINGMAN_KEYS.length >= 10);
});

test("liveries unlock by rank and unknown ids fall back to factory paint", () => {
  assert.equal(new Set(LIVERIES.map((l) => l.id)).size, LIVERIES.length);
  for (const l of LIVERIES) assert.ok(l.rank < RANKS.length && (l.hull === null) === (l.trim === null), l.id);
  assert.equal(liveryById("nope").id, "factory");
  assert.equal(liveryUnlocked(liveryById("sakura"), 0), false);
  assert.equal(liveryUnlocked(liveryById("sakura"), 1), true);
});
