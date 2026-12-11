import assert from "node:assert/strict";
import test from "node:test";
import { AIRCRAFT } from "../src/game/aircraft.js";
import { CFG } from "../src/game/config.js";
import { CAMPAIGNS, MISSIONS, campaignOf, missionsOf, waveUnits } from "../src/game/missions.js";
import { createGameState, hostileCount, startRun, stepGame } from "../src/game/model.js";
import { terrainHeight, theatre } from "../src/game/terrain.js";

const DT = 1 / 60, idle = { ix: 0, iy: 0, fire: false, boost: false, missile: false };
const idx = (id) => MISSIONS.findIndex((m) => m.id === id);
const run = (s, seconds, input = idle) => { const ev = []; for (let t = 0; t < seconds && s.phase === "playing"; t += DT) ev.push(...stepGame(s, input, DT).events); return ev; };
const spawn = (s) => { s.pause = 0.001; return stepGame(s, idle, DT).events; };

test("campaigns list their missions in order, old strait indexes stay put, and every wave fits the pool", () => {
  assert.deepEqual(MISSIONS.slice(0, 5).map((m) => m.campaign), Array(5).fill("strait"));
  for (const c of CAMPAIGNS) {
    const ms = missionsOf(c.id); assert.ok(ms.length >= 3, c.id);
    for (const m of ms) { assert.equal(campaignOf(m.index).id, c.id); if (m.aircraft != null) assert.ok(c.aircraft.includes(m.aircraft)); }
  }
  for (const m of MISSIONS) for (const w of m.waves) assert.ok(waveUnits(w) > 0 && waveUnits(w) <= CFG.maxEnemies, m.id);
});

test("a historical mission switches theatre, flies 1940s aircraft slower and gives fighters no radar lock", () => {
  const s = startRun(createGameState(3), 4, idx("midway-torpedo"));
  assert.equal(s.theatre, "pacific"); assert.equal(theatre(), "pacific"); assert.equal(s.campaign, "midway");
  assert.ok(s.tune.speed < startRun(createGameState(3), 0, 0).tune.speed);
  assert.equal(theatre(), "strait");
  startRun(s, 4, idx("midway-torpedo")); spawn(s);
  assert.ok(s.enemies.filter((e) => e.alive).every((e) => e.type === 6), "Zeros");
  assert.equal(s.player.missiles, 0);
  const ev = run(s, 0.2, { ...idle, missile: true });
  assert.ok(!ev.some((e) => e.type === "missile" || e.type === "locked"));
});

test("the Battle of Britain theatre has England, the Channel, the Thames and France where the missions need them", () => {
  startRun(createGameState(1), 8, idx("britain-london"));
  assert.ok(terrainHeight(-500, -350) > 0, "radar on the cliffs");
  assert.ok(terrainHeight(300, -1100) < -8, "convoy at sea");
  assert.ok(terrainHeight(600, 500) > 0, "airfield inland");
  assert.ok(terrainHeight(-700, 1000) < 0, "the Thames at the London docks");
  assert.ok(terrainHeight(-700, 1150) > 0, "London on its banks");
  assert.ok(terrainHeight(0, -3000) > 0, "France");
  startRun(createGameState(1), 4, idx("midway-attack"));
  assert.ok(terrainHeight(0, 150) < 0 && terrainHeight(-80, 255) > 0, "Midway lagoon and Sand Island");
});

test("bombers fly to their target; too many getting through loses the mission", () => {
  const i = idx("midway-attack"), s = startRun(createGameState(5), 4, i); spawn(s);
  const bombers = s.enemies.filter((e) => e.alive && e.bomber);
  assert.equal(bombers.length, MISSIONS[i].waves[0].bombers);
  assert.ok(bombers.every((e) => e.type === 7));
  s.player.hull = 1e9; s.tune.hull = 1e9;   // ignore the escorts; just watch the bombers
  const ev = run(s, 90);
  assert.ok(ev.some((e) => e.type === "leak" && e.name === "MIDWAY"));
  assert.equal(s.phase, "over"); assert.equal(s.reason, "target"); assert.ok(s.leaked > MISSIONS[i].goal.allowed);
});

test("shooting every bomber down wins a target mission", () => {
  const i = idx("britain-convoy"), s = startRun(createGameState(7), 9, i);
  for (let w = 0; w < MISSIONS[i].waves.length; w++) {
    spawn(s);
    assert.ok(s.enemies.some((e) => e.alive && e.bomber && e.type === 11), "Stukas");
    for (const e of s.enemies) if (e.alive) { e.hp = 1; s.bullets[0] = { alive: true, x: e.x, y: e.y, z: e.z, vx: 0, vy: 0, vz: 1, life: 1, hostile: false }; stepGame(s, idle, DT); }
  }
  assert.equal(s.phase, "won"); assert.equal(s.leaked, 0);
});

test("shadowing the carrier force for long enough wins; decor carriers cannot be sunk", () => {
  const i = idx("midway-sighting"), s = startRun(createGameState(2), 4, i); spawn(s);
  const decor = s.enemies.filter((e) => e.alive && e.decor);
  assert.equal(decor.length, 2); assert.equal(hostileCount(s), s.enemies.filter((e) => e.alive).length - 2);
  s.bullets[0] = { alive: true, x: decor[0].x, y: decor[0].y, z: decor[0].z, vx: 0, vy: 0, vz: 1, life: 1, hostile: false };
  stepGame(s, idle, DT); assert.equal(decor[0].hp, decor[0].max);
  s.player.hull = 1e9; s.tune.hull = 1e9;
  for (let t = 0; t < 60 && s.phase === "playing"; t += DT) { s.player.x = decor[0].x + 200; s.player.z = decor[0].z; stepGame(s, idle, DT); }
  assert.equal(s.phase, "won"); assert.ok(s.goalT >= MISSIONS[i].goal.seconds - 1e-9);
});

test("staying low wins the torpedo mission; flying high does not count", () => {
  const i = idx("midway-torpedo"), s = startRun(createGameState(4), 4, i); s.player.hull = s.tune.hull = 1e9;
  s.player.y = 400; run(s, 10, { ...idle, iy: -1 }); assert.ok(s.goalT < 10);
  for (let t = 0; t < 80 && s.phase === "playing"; t += DT) { s.player.y = 100; s.player.pitch = 0; stepGame(s, idle, DT); }
  assert.equal(s.phase, "won");
});

test("the Dauntless dive-bombs: a bomb falls, and two hits sink a carrier where guns barely scratch it", () => {
  const i = idx("midway-six-minutes"), s = startRun(createGameState(8), 5, i); spawn(s);
  assert.equal(s.player.missiles, AIRCRAFT[5].bombs);
  const c = s.enemies.find((e) => e.alive && e.carrier);
  for (let k = 0; k < 2; k++) {
    Object.assign(s.player, { x: c.x, y: 200, z: c.z, pitch: -1.1, missiles: 2 });
    const ev = stepGame(s, { ...idle, missile: true }, DT).events; assert.ok(ev.some((e) => e.type === "bomb"));
    const b = s.missiles.find((m) => m.alive && m.bomb); Object.assign(b, { x: c.x, z: c.z, vx: 0, vz: 0 });
    for (let t = 0; t < 8 && b.alive; t += DT) { b.x = c.x; b.z = c.z; stepGame(s, idle, DT); }
  }
  assert.equal(c.alive, false);
});

test("every historical mission runs to an end under a crude autopilot without throwing", () => {
  for (const [i, m] of MISSIONS.entries()) {
    if (m.campaign === "strait") continue;
    const s = startRun(createGameState(11 + i), m.aircraft, i);
    for (let t = 0; t < 400 && s.phase === "playing"; t += DT) {
      const e = s.enemies.find((q) => q.alive && !q.decor), p = s.player;
      let ix = 0, iy = 0;
      if (e) { const yaw = Math.atan2(e.x - p.x, -(e.z - p.z)), d = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)); ix = Math.max(-1, Math.min(1, d * 2)); iy = Math.max(-1, Math.min(1, -(Math.atan2(e.y - p.y, Math.hypot(e.x - p.x, e.z - p.z)) - p.pitch) * 2)); }
      stepGame(s, { ix, iy, fire: true, boost: false, missile: false }, DT);
      for (const q of s.enemies) assert.ok(Number.isFinite(q.x + q.y + q.z), m.id);
    }
    assert.ok(["playing", "won", "over"].includes(s.phase), m.id);
  }
});

test("every campaign but the strait's has five missions in play order, and later missions field tougher enemies", () => {
  for (const c of CAMPAIGNS) assert.equal(missionsOf(c.id).length, c.id === "duels" ? 10 : 5, c.id);
  const [first, , , , last] = missionsOf("hanoi");
  assert.deepEqual(missionsOf("hanoi").map((m) => m.id), ["hanoi-first-night", "hanoi-20-december", "hanoi-yen-vien", "hanoi-26-december", "hanoi-27-december"]);
  const hp = (i) => { const s = startRun(createGameState(1), 14, i); spawn(s); return Math.max(...s.enemies.filter((e) => e.alive && !e.bomber).map((e) => e.max)); };
  assert.ok(hp(last.index) > hp(first.index));
});

test("an Ace Duel is one named, tough ace in the mission's own theatre and aircraft; upgrades make the player tougher and faster", () => {
  const i = MISSIONS.findIndex((m) => m.id === "duel-hanoi"), s = startRun(createGameState(3), 14, i); spawn(s);
  const aces = s.enemies.filter((e) => e.alive);
  assert.equal(aces.length, 1); assert.equal(aces[0].name, "SHOWTIME"); assert.equal(aces[0].type, 15); assert.ok(aces[0].max > 200);
  assert.equal(s.theatre, "delta"); assert.equal(s.timeOfDay, "night");
  const base = startRun(createGameState(3), 0, 0).tune, up = startRun(createGameState(3), 0, 0, null, { engine: 5, armor: 5, guns: 5 }).tune;
  assert.ok(up.speed > base.speed && up.hull > base.hull && up.gunDmg > base.gunDmg);
  assert.equal(startRun(createGameState(3), 0, 0, null, { engine: 99 }).tune.speed, startRun(createGameState(3), 0, 0, null, { engine: 5 }).tune.speed);
});
