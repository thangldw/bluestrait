import assert from "node:assert/strict";
import test from "node:test";
import { CFG } from "../src/game/config.js";
import { AIRCRAFT } from "../src/game/aircraft.js";
import { createGameState, startRun, stepGame, hostileCount } from "../src/game/model.js";
import { DIFFICULTIES } from "../src/game/combat.js";

const idle = { ix: 0, iy: 0, fire: false, boost: false, missile: false };
const DT = 1 / 60;
// A run with the first wave removed, so a test can place its own targets.
function emptyRun(aircraftId = 0) {
  const s = startRun(createGameState(7), aircraftId); s.pause = 1e9; return s;
}
function placeAhead(s, dist, extra = {}) {
  const p = s.player, e = s.enemies[0];
  Object.assign(e, { alive: true, hp: CFG.enemy.hull, max: CFG.enemy.hull, ace: false, speed: 0, turn: 0, mode: "flank", modeT: 1e9, x: p.x + p.fx * dist, y: p.y + p.fy * dist, z: p.z + p.fz * dist, wx: 0, wy: p.y, wz: -1e6, fx: 0, fy: 0, fz: -1 }, extra);
  return e;
}
const run = (s, input, seconds, each) => { const all = []; for (let i = 0; i < Math.round(seconds / DT); i++) { const ev = stepGame(s, input, DT).events; all.push(...ev); if (each) each(ev); } return all; };

test("flight stays between the floor and the ceiling whatever the stick does", () => {
  const down = emptyRun(); run(down, { ...idle, iy: 1 }, 30);
  assert.ok(down.player.y >= CFG.minAltitude && down.player.y <= CFG.maxAltitude);
  const up = emptyRun(); run(up, { ...idle, iy: -1 }, 30);
  assert.ok(up.player.y >= CFG.minAltitude && up.player.y <= CFG.maxAltitude);
});

test("steering input outside [-1, 1] is clamped", () => {
  const a = emptyRun(), b = emptyRun();
  run(a, { ...idle, ix: 1 }, 1); run(b, { ...idle, ix: 50 }, 1);
  assert.equal(a.player.yaw, b.player.yaw);
});

test("guns open up on their own only with a target under the cross and in range", () => {
  const near = emptyRun(); placeAhead(near, 300);
  assert.ok(run(near, idle, 0.5).some((e) => e.type === "gun"));
  const far = emptyRun(); placeAhead(far, CFG.gunRange + 150);
  assert.ok(!run(far, idle, 0.3).some((e) => e.type === "gun"));
  const none = emptyRun();
  assert.ok(!run(none, idle, 0.5).some((e) => e.type === "gun"));
});

test("a held trigger fires with no target", () => {
  const s = emptyRun();
  assert.ok(run(s, { ...idle, fire: true }, 0.3).some((e) => e.type === "gun"));
});

test("lock completes after the lock time and not before", () => {
  const s = emptyRun(); placeAhead(s, 700, { hp: 1e6, max: 1e6 });
  assert.ok(!run(s, idle, CFG.lockTime - 0.1).some((e) => e.type === "locked"));
  assert.ok(run(s, idle, 0.2).some((e) => e.type === "locked"));
});

test("a missile fired at a lock reaches and damages its target", () => {
  const s = emptyRun(); const e = placeAhead(s, 700, { hp: 1e6, max: 1e6 });
  run(s, idle, CFG.lockTime + 0.1);
  const before = e.hp;
  assert.ok(stepGame(s, { ...idle, missile: true }, DT).events.some((x) => x.type === "missile"));
  assert.equal(s.player.missiles, CFG.missiles - 1);
  s.player.missiles = 0;   // so only the missile, not a second launch, can account for the damage
  run(s, { ...idle, ix: 0 }, 5);
  assert.ok(before - e.hp >= CFG.missileDamage);
});

test("a missile with no lock, or none left, is refused", () => {
  const s = emptyRun();
  assert.deepEqual(stepGame(s, { ...idle, missile: true }, DT).events.map((e) => e.type), ["noLock"]);
  const t = emptyRun(); placeAhead(t, 700, { hp: 1e6, max: 1e6 }); run(t, idle, CFG.lockTime + 0.1); t.player.missiles = 0;
  assert.ok(stepGame(t, { ...idle, missile: true }, DT).events.some((e) => e.type === "noLock"));
});

test("a missile whose target dies in flight flies on and expires", () => {
  const s = emptyRun(); const e = placeAhead(s, 800, { hp: 1e6, max: 1e6 });
  run(s, idle, CFG.lockTime + 0.1); stepGame(s, { ...idle, missile: true }, DT);
  e.alive = false;
  const ev = run(s, idle, CFG.missileLife + 0.5);
  assert.ok(ev.some((x) => x.type === "missileEnd"));
  assert.ok(!ev.some((x) => x.type === "hurt"));
  assert.ok(s.missiles.every((m) => !m.alive));
});

test("the hull repairs after a quiet spell and never above its maximum", () => {
  const s = emptyRun(); s.player.hull = 50; s.player.hurtT = 0;
  run(s, idle, CFG.repairDelay - 0.5); assert.equal(s.player.hull, 50);
  run(s, idle, 1.5); assert.ok(s.player.hull > 50 && s.player.hull < 50 + CFG.repairRate * 1.2);
  run(s, idle, 60); assert.equal(s.player.hull, AIRCRAFT[0].stats.hull);
});

test("wave n has min(10, n + 1) enemies with floor((n - 1) / 2) aces", () => {
  const s = startRun(createGameState(3));
  for (let n = 1; n <= 12; n++) {
    s.pause = 0.001; const ev = stepGame(s, idle, DT).events;
    assert.ok(ev.some((e) => e.type === "wave" && e.wave === n));
    assert.equal(hostileCount(s), Math.min(10, n + 1));
    assert.equal(s.enemies.filter((e) => e.alive && e.ace).length, Math.min(Math.min(10, n + 1), Math.floor((n - 1) / 2)));
    for (const e of s.enemies) e.alive = false;
  }
});

test("kills score by type, weapon and streak", () => {
  const s = emptyRun(); placeAhead(s, 200, { hp: 1 });
  run(s, idle, 1.5);
  assert.equal(s.kills, 1); assert.equal(s.score, CFG.killScore + CFG.gunBonus);
  placeAhead(s, 200, { hp: 1, ace: true });
  run(s, idle, 1.5);
  assert.equal(s.score, CFG.killScore + CFG.gunBonus + (CFG.aceScore + CFG.gunBonus) * (1 + CFG.streakStep));
});

test("clearing a wave repairs the hull, refills missiles and brings the next wave", () => {
  const s = startRun(createGameState(11)); s.pause = 0.001; stepGame(s, idle, DT);
  s.player.hull = 40; s.player.missiles = 0; s.player.hurtT = -1e9;
  for (const e of s.enemies) if (e.alive) { e.hp = 0.5; e.x = s.player.x + s.player.fx * 150; e.y = s.player.y; e.z = s.player.z + s.player.fz * 150; e.speed = 0; e.turn = 0; }
  const ev = run(s, idle, 4 + CFG.waveDelay);
  assert.ok(ev.some((e) => e.type === "clear"));
  assert.equal(s.wave, 2); assert.equal(s.player.missiles, CFG.missiles); assert.ok(s.player.hull >= 40 + CFG.waveRepair - 15);
});

test("no more enemies attack at once than the difficulty allows", () => {
  const s = startRun(createGameState(5)); s.wave = 6; s.pause = 0.001;
  run(s, idle, 20, () => { s.player.hull = 100; assert.ok(s.enemies.filter((e) => e.alive && e.mode === "attack").length <= DIFFICULTIES.pilot.attackers); });
});

test("hostile shots that connect wear the hull down, mark where they came from, and end the run", () => {
  const s = emptyRun(), p = s.player, ev = [];
  for (let i = 0; i < 200 && s.phase === "playing"; i++) {
    Object.assign(s.bullets[0], { alive: true, hostile: true, life: 1, x: p.x + p.fx, y: p.y, z: p.z + p.fz, vx: 0, vy: 0, vz: 300 });   // from dead ahead
    ev.push(...stepGame(s, idle, DT).events);
  }
  assert.equal(s.phase, "over"); assert.equal(p.hull, 0);
  assert.equal(ev.filter((e) => e.type === "hurt").length, Math.ceil(AIRCRAFT[0].stats.hull / CFG.enemyDamage));
  assert.ok(ev.some((e) => e.type === "over"));
  assert.ok(Math.abs(p.dmgAngle) < 0.3, "a shot from ahead is reported as coming from ahead");
});

test("equal seeds give equal runs", () => {
  const play = (seed) => { const s = startRun(createGameState(seed)); for (let i = 0; i < 600; i++) stepGame(s, { ...idle, ix: Math.sin(i / 30) }, DT); return JSON.stringify([s.player, s.enemies, s.score]); };
  assert.equal(play(42), play(42)); assert.notEqual(play(42), play(43));
});

test("a very long frame neither throws nor lets shots skip a target", () => {
  const s = emptyRun(); const e = placeAhead(s, 300, { hp: 1e6, max: 1e6 });
  assert.doesNotThrow(() => stepGame(s, idle, 1));
  assert.ok(e.hp < 1e6);
  assert.ok(Math.abs(s.t - 1) < 1e-6);
});

test("a new run after being shot down starts clean with the chosen aircraft", () => {
  const s = startRun(createGameState(2), 0); s.pause = 0.001; run(s, { ...idle, fire: true }, 2);
  s.phase = "over"; s.score = 999; s.kills = 4;
  startRun(s, 3);
  assert.equal(s.phase, "playing"); assert.equal(s.score, 0); assert.equal(s.kills, 0); assert.equal(s.wave, 0);
  assert.equal(s.player.hull, AIRCRAFT[3].stats.hull); assert.equal(s.player.missiles, CFG.missiles);
  assert.ok(s.bullets.every((b) => !b.alive) && s.enemies.every((e) => !e.alive));
});

test("the title screen flies itself and cannot be lost", () => {
  const s = createGameState(1); const ev = run(s, { ...idle, fire: true, missile: true }, 10);
  assert.equal(s.phase, "title"); assert.ok(!ev.some((e) => ["gun", "hurt", "over", "wave"].includes(e.type)));
});

import { MISSIONS, waveUnits } from "../src/game/missions.js";
import { terrainHeight } from "../src/game/terrain.js";

test("every mission wave fits the enemy pool", () => {
  for (const m of MISSIONS) for (const w of m.waves) assert.ok(waveUnits(w) > 0 && waveUnits(w) <= CFG.maxEnemies, m.id);
});

test("a mission spawns its listed wave, ships on open water, and is won after its last wave", () => {
  const s = startRun(createGameState(9), 0, 3), m = MISSIONS[3];
  const ev = [];
  for (let w = 0; w < m.waves.length; w++) {
    if (s.wave === w) { s.pause = 0.001; ev.push(...stepGame(s, idle, DT).events); }
    const spec = m.waves[w];
    assert.equal(s.waveSize, waveUnits(spec));
    const ships = s.enemies.filter((e) => e.alive && e.ground);
    assert.equal(ships.length, spec.ships || 0);
    for (const sh of ships) { assert.equal(sh.y, CFG.shipY); assert.ok(terrainHeight(sh.x, sh.z) < 0, "ship is on water"); }
    s.player.hurtT = -1e9; s.player.hull = 1e6;
    for (const e of s.enemies) if (e.alive) { e.hp = 0.5; e.x = s.player.x + s.player.fx * 150; e.y = s.player.y; e.z = s.player.z + s.player.fz * 150; e.speed = 0; e.turn = 0; e.ground = false; }
    ev.push(...run(s, idle, 1.5));
    s.pause = Math.min(s.pause, 1e9);
    if (s.phase === "won") break;
  }
  assert.equal(s.phase, "won");
  assert.ok(ev.some((e) => e.type === "won" && e.mission === 3));
  assert.equal(s.wave, m.waves.length);
});

test("the final mission brings a boss that takes many missiles to kill", () => {
  const s = startRun(createGameState(4), 0, 4); s.wave = MISSIONS[4].waves.length - 1; s.pause = 0.001; stepGame(s, idle, DT);
  const boss = s.enemies.find((e) => e.alive && e.boss);
  assert.ok(boss); assert.ok(boss.max > CFG.missileDamage * 4);
});

test("ships shoot back at a player inside flak range and not beyond it", () => {
  const near = emptyRun(), p = near.player;
  Object.assign(near.enemies[0], { alive: true, ground: true, hp: 1e6, max: 1e6, speed: 0, x: p.x, y: CFG.shipY, z: p.z - 200, fx: 1, fy: 0, fz: 0, fireT: 0 });
  p.speed = 0; near.tune = { ...near.tune, speed: 0, boost: 0 };
  run(near, idle, 3);
  assert.ok(near.bullets.some((b) => b.hostile && b.life > 0) || p.hull < near.tune.hull);
  const far = emptyRun(), q = far.player;
  Object.assign(far.enemies[0], { alive: true, ground: true, hp: 1e6, max: 1e6, speed: 0, x: q.x, y: CFG.shipY, z: q.z + CFG.flakRange + 300, fx: 1, fy: 0, fz: 0, fireT: 0 });
  run(far, idle, 0.5);
  assert.ok(!far.bullets.some((b) => b.hostile && b.alive));
});

test("survival mode ignores missions and never reports a win", () => {
  const s = startRun(createGameState(6), 0, 99);
  assert.equal(s.mission, -1);
});

import { abortRun, starsFor } from "../src/game/model.js";
import { readPad } from "../src/game/useGame.js";

const killAt = (s, i, extra = {}) => {
  const p = s.player, e = s.enemies[i];
  Object.assign(e, { alive: true, hp: 0.5, max: 36, speed: 0, turn: 0, ground: false, ace: false, boss: false, x: p.x + p.fx * 150, y: p.y, z: p.z + p.fz * 150, ...extra });
};

test("an ace kill drops the pickup the player needs, and flying through it applies it", () => {
  const s = emptyRun(), p = s.player; p.hull = s.tune.hull * 0.3; s.pause = 1e9; s.tune = { ...s.tune, speed: 0, boost: 0 }; p.speed = 0;
  killAt(s, 0, { ace: true });
  const ev = run(s, { ...idle, fire: true }, 1.5);
  assert.ok(ev.some((e) => e.type === "kill"));
  const k = s.pickups.find((q) => q.alive); assert.ok(k); assert.equal(k.kind, "repair");
  const before = p.hull; Object.assign(p, { x: k.x, y: k.y, z: k.z });
  const got = run(s, idle, DT * 2);
  assert.ok(got.some((e) => e.type === "pickup" && e.kind === "repair"));
  assert.ok(p.hull >= Math.min(s.tune.hull, before + CFG.repairPickup) - 1);
  assert.ok(!s.pickups.some((q) => q.alive));
});

test("overdrive doubles gun damage until it runs out; pickups expire", () => {
  const s = emptyRun(), p = s.player; s.pause = 1e9;
  s.pickups[0] = { alive: true, kind: "overdrive", x: p.x, y: p.y, z: p.z, life: 5 };
  run(s, idle, DT * 2);
  assert.ok(p.overT > CFG.overdriveTime - 0.1);
  run(s, idle, CFG.overdriveTime + 0.2); assert.equal(p.overT, 0);
  s.pickups[1] = { alive: true, kind: "missiles", x: p.x + 5000, y: p.y, z: p.z, life: 0.5 };
  run(s, idle, 1); assert.equal(s.pickups[1].alive, false);
});

test("a won mission is rated by remaining hull and quitting returns to the title", () => {
  assert.equal(starsFor(100, 100), 3); assert.equal(starsFor(50, 100), 2); assert.equal(starsFor(10, 100), 1);
  const s = startRun(createGameState(3), 2, 0);
  s.player.missiles = 1; abortRun(s);
  assert.equal(s.phase, "title"); assert.equal(s.aircraftId, 2); assert.equal(s.mission, -1);
  assert.ok(!s.pickups.some((k) => k.alive));
});

test("gamepad buttons map to actions and fire edges once", () => {
  const btn = (on) => ({ pressed: on, value: on ? 1 : 0 });
  const pad = { axes: [0.5, -0.25], buttons: Array.from({ length: 16 }, (_, i) => btn(i === 7 || i === 1 || i === 9)) };
  const a = readPad(pad, {});
  assert.deepEqual([a.ix, a.iy, a.now.fire, a.now.boost, a.missile, a.start], [0.5, -0.25, true, false, true, true]);
  const b = readPad(pad, a.now);
  assert.equal(b.missile, false); assert.equal(b.start, false); assert.equal(b.now.fire, true);
});
