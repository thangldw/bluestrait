import assert from "node:assert/strict";
import test from "node:test";
import { dailyView, MODIFIERS, modifierFor, recordDaily, seedFor, tokyoDay } from "../src/game/daily.js";
import { CFG } from "../src/game/config.js";
import { createGameState, startRun, stepGame } from "../src/game/model.js";

const idle = { ix: 0, iy: 0, fire: false, boost: false, missile: false };

test("the day's modifier and seed are the same for everyone and rotate daily", () => {
  assert.equal(tokyoDay(new Date("2026-12-09T15:30:00Z")), "2026-12-10");
  assert.equal(modifierFor("2026-12-10"), modifierFor("2026-12-10"));
  const week = Array.from({ length: MODIFIERS.length }, (_, k) => modifierFor(`2026-12-${String(10 + k).padStart(2, "0")}`).id);
  assert.equal(new Set(week).size, MODIFIERS.length);
  assert.ok(seedFor("2026-12-10") > 0); assert.notEqual(seedFor("2026-12-10"), seedFor("2026-12-11"));
});

test("streaks continue on consecutive days, reset after a gap, and keep today's best", () => {
  let r = recordDaily(null, "2026-12-10", 500);
  assert.deepEqual([r.streak, r.best, r.newBest], [1, 500, true]);
  r = recordDaily(r, "2026-12-10", 300); assert.deepEqual([r.streak, r.best, r.newBest], [1, 500, false]);
  r = recordDaily(r, "2026-12-11", 200); assert.deepEqual([r.streak, r.best], [2, 200]);
  r = recordDaily(r, "2026-12-14", 900); assert.equal(r.streak, 1);
  assert.deepEqual(dailyView(r, "2026-12-15"), { best: 0, streak: 1, played: false });
  assert.deepEqual(dailyView(r, "2026-12-17"), { best: 0, streak: 0, played: false });
  assert.deepEqual(dailyView("junk", "2026-12-17"), { best: 0, streak: 0, played: false });
});

test("modifiers change the waves: aces, flak ships and swarms; campaign runs ignore them", () => {
  const wave = (mod) => { const s = startRun(createGameState(5), 0, -1, mod); s.wave = 3; s.pause = 0.001; stepGame(s, idle, 1 / 60); return s.enemies.filter((e) => e.alive); };
  assert.ok(wave("aces").every((e) => e.ace));
  assert.equal(wave("flak").filter((e) => e.ground).length, 2);
  const swarm = wave("swarm"), plain = wave(null);
  assert.ok(swarm.length > plain.length); assert.ok(swarm.filter((e) => !e.ace && !e.ground).every((e) => e.max < CFG.enemy.hull));
  assert.equal(startRun(createGameState(5), 0, 0, "aces").mod, null);
});
