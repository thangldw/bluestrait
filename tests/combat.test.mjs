import assert from "node:assert/strict";
import test from "node:test";
import { CFG } from "../src/game/config.js";
import { createGameState, startRun, stepGame } from "../src/game/model.js";
import { DIFFICULTIES, launchThreat, nearestThreat, timeScale } from "../src/game/combat.js";
import { LESSONS } from "../src/game/training.js";
import { MISSIONS } from "../src/game/missions.js";

const idle = { ix: 0, iy: 0 }, DT = 1 / 60;
const run = (s, input, seconds) => { const all = []; for (let i = 0; i < Math.round(seconds / DT); i++) all.push(...stepGame(s, typeof input === "function" ? input(i) : input, DT).events); return all; };
const quiet = (aircraft = 0, opts) => { const s = startRun(createGameState(7), aircraft, -1, null, null, opts); s.pause = 1e9; return s; };
const chase = (s, dist = 500) => { const p = s.player; launchThreat(s, { x: p.x - p.fx * dist, y: p.y, z: p.z - p.fz * dist }, []); };
const place = (s, extra = {}) => { const p = s.player; return Object.assign(s.enemies[0], { alive: true, type: 0, hp: 36, max: 36, ace: false, boss: false, ground: false, bomber: false, speed: 0, turn: 0, mode: "flank", modeT: 1e9, x: p.x, y: p.y, z: p.z - 300, wx: 0, wy: p.y, wz: -1e6, fx: 0, fy: 0, fz: -1, ...extra }); };

test("a hostile missile left alone hits the player and hurts", () => {
  const s = quiet(); chase(s); const ev = run(s, idle, CFG.threatLife);
  assert.ok(ev.some((e) => e.type === "hurt")); assert.ok(s.player.hull < s.tune.hull);
});

test("flares lure the missile away, are used up and come back", () => {
  const s = quiet(); chase(s, 380); const ev = run(s, (i) => ({ ...idle, flare: i === 5 }), 5);
  assert.ok(ev.some((e) => e.type === "decoy")); assert.ok(!ev.some((e) => e.type === "hurt"));
  assert.equal(s.player.flares, CFG.flares - 1);
  run(s, idle, CFG.flareReload); assert.equal(s.player.flares, CFG.flares);
});

test("a late roll throws the missile off, scores and fills Focus; an early one does not", () => {
  const late = quiet(); chase(late); let rolled = false;
  const ev = run(late, () => { const n = nearestThreat(late), go = !rolled && n && n.dist < CFG.dodgeRange * 0.7; if (go) rolled = true; return { ...idle, roll: go ? 1 : 0 }; }, CFG.threatLife);
  assert.ok(ev.some((e) => e.type === "dodge")); assert.ok(!ev.some((e) => e.type === "hurt")); assert.equal(late.dodges, 1); assert.ok(late.player.focus > 0); assert.ok(late.score > 0);
  const early = quiet(); chase(early); const ev2 = run(early, (i) => ({ ...idle, roll: i === 0 ? 1 : 0 }), CFG.threatLife);
  assert.ok(!ev2.some((e) => e.type === "dodge")); assert.ok(ev2.some((e) => e.type === "hurt"));
});

test("shots pass through a rolling aircraft, and rolls cool down", () => {
  const s = quiet(), p = s.player, shot = () => Object.assign(s.bullets[0], { alive: true, hostile: true, life: 1, x: p.x + p.fx, y: p.y, z: p.z + p.fz, vx: 0, vy: 0, vz: 300 });
  stepGame(s, { ...idle, roll: 1 }, DT); shot(); stepGame(s, idle, DT); assert.equal(p.hull, s.tune.hull);
  const again = run(s, { ...idle, roll: 1 }, CFG.rollCooldown - 0.2); assert.ok(!again.some((e) => e.type === "roll"));
  run(s, idle, 1); shot(); stepGame(s, idle, DT); assert.ok(p.hull < s.tune.hull);
});

test("Focus needs a full meter, slows the world and runs out", () => {
  const s = quiet(); stepGame(s, { ...idle, focus: true }, DT); assert.equal(timeScale(s), 1);
  s.player.focus = 1; stepGame(s, { ...idle, focus: true }, DT); assert.equal(timeScale(s), CFG.focusScale); assert.equal(s.player.focus, 0);
  run(s, idle, CFG.focusTime + 0.1); assert.equal(timeScale(s), 1);
});

test("aces launch missiles in the missile age and never in the 1940s", () => {
  const launches = (aircraft, type) => { const s = quiet(aircraft); place(s, { ace: true, type, missileT: 0, fz: 1, z: s.player.z - 500 }); return run(s, idle, 0.2).some((e) => e.type === "inbound"); };
  assert.equal(launches(0, 2), true); assert.equal(launches(8, 10), false); assert.equal(quiet(8).tune.flares, 0);
});

test("difficulty changes the damage taken and the score, and an unknown one means Pilot", () => {
  const hurt = (difficulty) => { const s = quiet(0, { difficulty }); chase(s); run(s, idle, 6); return s.tune.hull - Math.min(s.tune.hull, s.player.hull); };
  assert.ok(hurt("recruit") < hurt("pilot") && hurt("pilot") < hurt("ace"));
  assert.equal(quiet(0, { difficulty: "constructor" }).rules.id, "pilot"); assert.equal(quiet(0).rules.attackers, DIFFICULTIES.pilot.attackers);
});

test("the flagship turns savage once, at half strength", () => {
  const s = quiet(); place(s, { boss: true, hp: 200, max: 420, y: s.player.y + 100 });
  assert.equal(run(s, idle, 0.5).filter((e) => e.type === "rage").length, 1);
});

test("Pip flies formation, shoots enemies down for half points without touching the player's streak, and takes orders", () => {
  const s = quiet(0, { ally: true }); run(s, idle, 6);
  assert.ok(Math.hypot(s.ally.x - s.player.x, s.ally.y - s.player.y, s.ally.z - s.player.z) < 140, "keeps formation");
  stepGame(s, { ...idle, order: true }, DT); assert.equal(s.ally.order, "attack");
  const a = s.ally; place(s, { hp: 3, x: a.x + a.fx * 200, y: a.y + a.fy * 200, z: a.z + a.fz * 200 }); s.player.x += 900; a.thinkT = 0;
  const kill = run(s, (i) => ({ ix: i % 60 < 30 ? 0.3 : -0.3, iy: 0 }), 4).find((e) => e.type === "kill");
  assert.ok(kill?.byAlly); assert.equal(s.kills, 0); assert.equal(s.streak, 0); assert.ok(s.score > 0 && s.score < CFG.killScore);
  assert.equal(startRun(createGameState(1), 0, MISSIONS.findIndex((m) => m.duel), null, null, { ally: true }).ally, null, "duels are one against one");
});

test("Flight School teaches every lesson in order and cannot be lost", () => {
  const s = startRun(createGameState(9), 0, -1, null, null, { training: true }), done = []; let t = 0;
  for (; t < 200 && s.phase === "playing"; t += DT) {
    const id = LESSONS[s.training.step], p = s.player, e = s.enemies[0], n = nearestThreat(s); let ix = 0, iy = 0;
    if (id === "steer") ix = 1;
    if ((id === "guns" || id === "missile") && e.alive) { const d = Math.atan2(e.x - p.x, p.z - e.z) - p.yaw; ix = Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 2)); iy = Math.max(-1, Math.min(1, -(Math.atan2(e.y - p.y, Math.hypot(e.x - p.x, e.z - p.z)) - p.pitch) * 2)); }
    done.push(...stepGame(s, { ix, iy, boost: id === "boost", roll: id === "roll" ? 1 : 0, missile: id === "missile" && p.lockT >= CFG.lockTime, flare: id === "flares" && n && n.dist < 300, focus: id === "focus" }, DT).events.filter((q) => q.type === "lesson").map((q) => q.id));
  }
  assert.deepEqual(done, LESSONS); assert.equal(s.phase, "won"); assert.ok(t < 120);
});

test("letting go of the stick makes hits hurt more; steering clears it", () => {
  const hitAfter = (input) => { const s = quiet(); run(s, input, CFG.steadyGrace + 1); chase(s, 300); run(s, input, 4); return s.tune.hull - s.player.hull; };
  const still = quiet(); run(still, idle, CFG.steadyGrace + 1); assert.ok(still.player.steadyT > CFG.steadyGrace);
  run(still, { ix: 0.6, iy: 0 }, 0.1); assert.equal(still.player.steadyT, 0);
  assert.ok(hitAfter(idle) > CFG.threatDamage * 1.5);
});

test("no mission wins itself: hands off the controls, some of eight tries fail", () => {
  for (const id of ["first-contact", "pearl-haleiwa", "boden-home", "korea-first", "kure-matsuyama"]) {
    const m = MISSIONS.findIndex((q) => q.id === id); let won = 0;
    for (let k = 1; k <= 8; k++) { const s = startRun(createGameState(k * 97), MISSIONS[m].aircraft ?? 0, m, null, null, { difficulty: "pilot", ally: true }); for (let i = 0; i < 60 * 120 && s.phase === "playing"; i++) stepGame(s, idle, DT); if (s.phase === "won") won++; }
    assert.ok(won < 8, `${id} was won ${won} times out of 8`);
  }
});

test("ships stay where the player can reach them", () => {
  const m = MISSIONS.findIndex((q) => q.id === "picket-line");
  for (let k = 1; k <= 12; k++) {
    const s = startRun(createGameState(k * 97), 0, m); Object.assign(s.player, { x: 900, z: 1100 }); run(s, idle, 2);
    const ships = s.enemies.filter((e) => e.ground && e.alive); assert.ok(ships.length);
    s.player.hull = 1e9; for (let i = 0; i < 60 * 60; i++) { stepGame(s, { ix: 1, iy: 0 }, DT); for (const e of ships) if (e.alive) assert.ok(Math.hypot(e.x, e.z) < CFG.arenaRadius, `seed ${k}`); }
  }
});
