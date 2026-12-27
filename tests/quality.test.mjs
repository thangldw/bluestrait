import assert from "node:assert/strict";
import test from "node:test";
import { LEVELS, QUALITY, createGovernor, guessLevel, lowerLevel } from "../src/game/quality.js";

const run = (g, fps, seconds, target) => { const out = []; for (let t = 0; t < seconds; t += 1 / fps) { const a = g.feed(1 / fps, target); if (a) out.push(a); } return out; };

test("the first guess fits the device", () => {
  assert.equal(guessLevel({ cores: 8, memory: 8, gpu: "ANGLE (Apple, ANGLE Metal Renderer: Apple M2)" }), "high");
  assert.equal(guessLevel({ cores: 8, memory: 8, gpu: "ANGLE (Intel, Intel(R) UHD Graphics 620)" }), "medium");
  assert.equal(guessLevel({ cores: 8, memory: 8, gpu: "Google SwiftShader" }), "min");
  assert.equal(guessLevel({ coarse: true, cores: 8, memory: 2, gpu: "Adreno (TM) 618" }), "low");
  assert.equal(guessLevel({ coarse: true, cores: 8, memory: 8, gpu: "Adreno (TM) 506" }), "low");
  assert.equal(guessLevel({ coarse: true, cores: 6, gpu: "Apple GPU" }), "medium");   // Safari does not tell the memory
  assert.equal(guessLevel(), "high");
});

test("each level down asks for no more than the one above", () => {
  for (let i = 1; i < LEVELS.length; i++) for (const k of ["dpr", "samples", "bloom", "puffs", "fx", "overlay", "shadow"]) assert.ok(QUALITY[LEVELS[i - 1]][k] <= QUALITY[LEVELS[i]][k], `${LEVELS[i]} ${k}`);
  assert.equal(lowerLevel("low"), "min"); assert.equal(lowerLevel("min"), null);
});

test("a steady frame rate is left alone, on its own target", () => {
  assert.deepEqual(run(createGovernor(), 60, 60), []); assert.deepEqual(run(createGovernor(), 120, 60), []);
  assert.deepEqual(run(createGovernor(), 30, 60, 30), []);
});

test("one hiccup changes nothing; staying slow lowers the resolution, then the level", () => {
  const g = createGovernor(); run(g, 60, 5); assert.deepEqual(run(g, 20, 1.4), []); assert.deepEqual(run(g, 60, 10), []);
  const acts = run(g, 40, 60); assert.ok(acts[0].scale < 1); assert.ok(acts.some((a) => a.lower));
  const bad = run(createGovernor(), 12, 8); assert.ok(bad[0].lower, "very slow goes straight to the next level");
  assert.equal(createGovernor().feed(5), null);
});

test("the resolution does not see-saw: a scale that was too slow is not tried again", () => {
  const g = createGovernor(); let changes = 0, last = 1;
  for (let t = 0; t < 600;) { const fps = g.scale > 0.8 ? 40 : 60; t += 1 / fps; g.feed(1 / fps); if (g.scale !== last) { changes++; last = g.scale; } }
  assert.ok(changes <= 3, `${changes} changes`); assert.ok(g.scale <= 0.8);
});
