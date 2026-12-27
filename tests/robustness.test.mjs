import assert from "node:assert/strict";
import test from "node:test";
import { readStore, writeStore } from "../src/storage.js";
import { shouldIgnoreKey, steerFromPointer } from "../src/input.js";
import { shouldPublish, snapshot } from "../src/game/publish.js";
import { createGameState, startRun } from "../src/game/model.js";
import { createFlightAudio } from "../src/game/audio.js";

const target = (matches) => ({ closest: (selector) => (selector.split(",").map((x) => x.trim()).some((x) => matches.includes(x)) ? {} : null) });

test("storage helpers survive a throwing localStorage", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() { throw new DOMException("denied", "SecurityError"); },
  });
  try {
    assert.equal(readStore("k", "fallback"), "fallback");
    assert.doesNotThrow(() => writeStore("k", 1));
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  }
});

test("storage helpers read and write through localStorage when available", () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  try {
    assert.equal(readStore("a", "x"), "x");
    writeStore("a", 5);
    assert.equal(readStore("a", "x"), "5");
  } finally { delete globalThis.localStorage; }
});

test("a focused button still lets flight keys through but keeps Enter and Space", () => {
  const button = target(["button"]);
  assert.equal(shouldIgnoreKey({ target: button, key: "ArrowLeft", code: "ArrowLeft" }), false);
  assert.equal(shouldIgnoreKey({ target: button, key: "a", code: "KeyA" }), false);
  assert.equal(shouldIgnoreKey({ target: button, key: "Enter", code: "Enter" }), true);
  assert.equal(shouldIgnoreKey({ target: button, key: " ", code: "Space" }), true);
  assert.equal(shouldIgnoreKey({ target: target(["input"]), key: "a", code: "KeyA" }), true);
  assert.equal(shouldIgnoreKey({ target: target([]), key: "Enter", code: "Enter" }), false);
});

test("pointer steering is centred, proportional and clamped, even far outside the window", () => {
  assert.deepEqual(steerFromPointer(500, 300, 1000, 600), { ix: 0, iy: 0 });
  const half = steerFromPointer(500 + 126, 300, 1000, 600);
  assert.ok(Math.abs(half.ix - 0.5) < 1e-9 && half.iy === 0);
  assert.deepEqual(steerFromPointer(1e6, -1e6, 1000, 600), { ix: 1, iy: -1 });
  assert.deepEqual(steerFromPointer(NaN, undefined, 0, 0), { ix: 0, iy: 0 });
});

test("the HUD snapshot carries what the interface shows", () => {
  const snap = snapshot(startRun(createGameState(4), 3));
  assert.deepEqual(snap, { phase: "playing", score: 0, wave: 0, waveSize: 0, hostile: 0, kills: 0, hull: 130, hullMax: 130, missiles: 4, aircraftId: 3, mission: -1, missionWaves: 0, ships: 0, boss: -1, overdrive: 0, stars: 0, mod: null, campaign: "strait", era: "jet", bombs: 0, armsMax: 4, reason: null, goal: null,
    flares: 3, flaresMax: 3, focus: 0, focusOn: false, rollReady: true, ally: null, difficulty: "pilot", dodges: 0, accuracy: 0, lesson: null });
  const school = snapshot(startRun(createGameState(4), 0, -1, null, null, { training: true }));
  assert.deepEqual(school.lesson, { id: "steer", step: 0, of: 7, progress: 0 });
});

test("HUD publishing is throttled but changes a player would notice publish at once", () => {
  const base = snapshot(startRun(createGameState(1)));
  assert.equal(shouldPublish(null, base, [], 0, 0), true);
  assert.equal(shouldPublish(base, { ...base, score: 5 }, [], 10, 0), false);
  assert.equal(shouldPublish(base, { ...base, score: 5 }, [], 100, 0), true);
  for (const change of [{ phase: "over" }, { wave: 1 }, { kills: 1 }, { missiles: 3 }, { hostile: 2 }, { boss: 40 }]) assert.equal(shouldPublish(base, { ...base, ...change }, [], 10, 0), true);
  assert.equal(shouldPublish(base, base, [{ type: "hurt" }], 10, 0), true);
  assert.equal(shouldPublish(base, base, [{ type: "gun" }], 10, 0), false);
});

test("audio is inert without a browser audio context", () => {
  const audio = createFlightAudio();
  assert.doesNotThrow(() => { audio.unlock(); audio.setEnabled(false); audio.setIntensity(2); audio.play("kill", { streak: 3 }); audio.play("no-such-sound"); audio.dispose(); });
});
