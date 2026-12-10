import { CFG } from "./config.js";
import { AIRCRAFT } from "./aircraft.js";
import { steerToward, updateEnemy } from "./ai.js";
import { MISSIONS } from "./missions.js";
import { terrainHeight } from "./terrain.js";

export const MAX_BULLETS = 420;
export const MAX_MISSILES = 6;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function tuneFor(aircraftId) {
  const s = AIRCRAFT[aircraftId].stats;
  return { speed: CFG.baseSpeed + CFG.speedPerAgility * s.agility, boost: CFG.baseBoost + CFG.boostPerAgility * s.agility,
    yawRate: CFG.yawRate * s.agility, pitchRate: CFG.pitchRate * s.agility, hull: s.hull, gunRate: CFG.gunRate * s.guns };
}
function makeRng(state) {
  return () => { state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0; return state.seed / 4294967296; };
}
function newPlayer(tune) {
  return { x: 0, y: 210, z: 520, fx: 0, fy: 0, fz: -1, yaw: 0, pitch: 0, bank: 0, speed: tune.speed, hull: tune.hull, missiles: CFG.missiles, reloadT: 0, fireT: 0, gunSide: 1,
    lock: -1, lockT: 0, tickT: 0, hurtT: 99, dmgAngle: 0, dmgT: 99, overT: 0 };
}
const newEnemy = (i) => ({ alive: false, type: i % 4, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, dx: 0, dy: 0, dz: 1, wx: 0, wy: 200, wz: 0, bx: 1, by: 0, bz: 0, lx: 0, ly: 0, lz: 0,
  speed: CFG.enemy.speed, turn: CFG.enemy.turn, hp: 0, max: 1, ace: false, ground: false, boss: false, mode: "flank", modeT: 0, fireT: 1, burst: 0, bank: 0, phase: i * 1.7 });

export function createGameState(seed, aircraftId = 0) {
  const tune = tuneFor(aircraftId);
  const state = { phase: "title", seed: (seed >>> 0) || 1, t: 0, aircraftId, tune, mission: -1, wave: 0, waveSize: 0, pause: 0, score: 0, kills: 0, streak: 0, streakT: 0, attackers: 0,
    player: newPlayer(tune), enemies: Array.from({ length: CFG.maxEnemies }, (_, i) => newEnemy(i)),
    bullets: Array.from({ length: MAX_BULLETS }, () => ({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, hostile: false })), bulletNext: 0,
    missiles: Array.from({ length: MAX_MISSILES }, () => ({ alive: false, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1, target: -1, life: 0, speed: 0 })),
    pickups: Array.from({ length: CFG.maxPickups }, () => ({ alive: false, kind: "repair", x: 0, y: 0, z: 0, life: 0 })), stars: 0 };
  // title screen: a few aircraft circling so there is something to look at
  for (let k = 0; k < 3; k++) {
    const e = state.enemies[k], a = k * 2.1;
    Object.assign(e, { alive: true, hp: CFG.enemy.hull, max: CFG.enemy.hull, x: Math.cos(a) * 220, y: 200 + k * 30, z: 380 + Math.sin(a) * 220, fx: -Math.sin(a), fy: 0, fz: Math.cos(a) });
  }
  return state;
}

// mission < 0 is the endless survival run; otherwise an index into MISSIONS.
// `mod` is a Daily Sortie modifier id (daily.js) or null; it only applies to Survival.
export function startRun(state, aircraftId = state.aircraftId, mission = -1, mod = null) {
  const tune = tuneFor(aircraftId);
  Object.assign(state, { phase: "playing", t: 0, aircraftId, tune, mission: MISSIONS[mission] ? mission : -1, mod: MISSIONS[mission] ? null : mod, wave: 0, waveSize: 0, pause: 1.2, score: 0, kills: 0, streak: 0, streakT: 0, attackers: 0, player: newPlayer(tune) });
  for (const e of state.enemies) e.alive = false;
  for (const b of state.bullets) b.alive = false;
  for (const m of state.missiles) m.alive = false;
  for (const k of state.pickups) k.alive = false;
  state.stars = 0;
  return state;
}

// Leave a run (pause menu "quit"): back to the title flyover, keeping the chosen aircraft.
export function abortRun(state) {
  const fresh = createGameState(state.seed, state.aircraftId);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  return state;
}

// Star rating for a won mission from the hull left at the end.
export const starsFor = (hull, max) => (hull >= max * 0.7 ? 3 : hull >= max * 0.35 ? 2 : 1);

function dropPickup(state, e) {
  const p = state.player, slot = state.pickups.find((k) => !k.alive);
  if (!slot || !(state.mod === "rain" || e.ace || e.boss || e.ground || state.kills % CFG.pickupEvery === 0)) return;
  const kind = p.hull < state.tune.hull * 0.6 ? "repair" : p.missiles < 2 ? "missiles" : "overdrive";
  Object.assign(slot, { alive: true, kind, x: e.x, y: e.ground ? CFG.shipY + CFG.pickupY : e.y, z: e.z, life: CFG.pickupLife });
}

export const hostileCount = (state) => state.enemies.reduce((n, e) => n + (e.alive ? 1 : 0), 0);

function spawnWave(state, rng, events) {
  const p = state.player, mission = MISSIONS[state.mission];
  let spec;
  if (mission) { spec = mission.waves[state.wave]; if (!spec) return; }
  else {
    const mod = state.mod, n = Math.min(CFG.maxEnemies, state.wave + (mod === "swarm" ? 4 : 2)), aces = mod === "aces" ? n : Math.min(n, Math.floor(state.wave / 2));
    const ships = mod === "flak" ? Math.min(2, CFG.maxEnemies - n) : 0;
    spec = { air: n - aces - ships, aces, ships };
    if (spec.air < 0) { spec.aces += spec.air; spec.air = 0; }
  }
  const kinds = [...Array(spec.boss || 0).fill("boss"), ...Array(spec.aces || 0).fill("ace"), ...Array(spec.air || 0).fill("air"), ...Array(spec.ships || 0).fill("ship")].slice(0, CFG.maxEnemies);
  state.wave++; state.waveSize = kinds.length; state.attackers = 0;
  kinds.forEach((kindName, k) => {
    const e = state.enemies[k], kind = CFG[kindName === "air" ? "enemy" : kindName], ground = kindName === "ship";
    Object.assign(e, { alive: true, ace: kindName === "ace", boss: kindName === "boss", ground, hp: kind.hull, max: kind.hull, speed: kind.speed, turn: kind.turn || 0, mode: "flank", modeT: 0, fireT: 1 + rng() * 2, burst: 0, bank: 0 });
    if (state.mod === "swarm" && kindName === "air") { e.hp = e.max = Math.round(kind.hull * 0.6); }
    if (ground) {
      // a patch of open sea ahead-ish of the player, well clear of the islands
      let x = 0, z = 0;
      for (let tries = 0; tries < 24; tries++) { const a = rng() * 6.283, r = 520 + rng() * 420; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; if (terrainHeight(x, z) < -8) break; }
      const h = rng() * 6.283; Object.assign(e, { x, y: CFG.shipY, z, fx: Math.cos(h), fy: 0, fz: Math.sin(h) });
      return;
    }
    const a = rng() * 6.283, r = (kindName === "boss" ? 900 : 620) + rng() * 160;
    Object.assign(e, { x: p.x + Math.cos(a) * r, y: clamp(p.y + (rng() - 0.5) * 160, CFG.minAltitude + 40, CFG.maxAltitude - 40), z: p.z + Math.sin(a) * r });
    const l = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z) || 1; e.fx = (p.x - e.x) / l; e.fy = (p.y - e.y) / l; e.fz = (p.z - e.z) / l;
  });
  if (state.wave > 1) { p.hull = Math.min(state.tune.hull, p.hull + CFG.waveRepair); p.missiles = CFG.missiles; }
  events.push({ type: "wave", wave: state.wave, ships: spec.ships || 0, boss: Boolean(spec.boss) });
}

function shoot(state, x, y, z, dx, dy, dz, speed, hostile) {
  const b = state.bullets[state.bulletNext]; state.bulletNext = (state.bulletNext + 1) % MAX_BULLETS;
  Object.assign(b, { alive: true, x, y, z, vx: dx * speed, vy: dy * speed, vz: dz * speed, life: hostile ? 1.3 : CFG.gunRange / speed, hostile });
}

function damageEnemy(state, e, amount, byMissile, events) {
  if (!e.alive) return;
  e.hp -= amount; events.push({ type: "hit", x: e.x, y: e.y, z: e.z });
  if (e.hp > 0) return;
  e.alive = false; if (e.mode === "attack") state.attackers = Math.max(0, state.attackers - 1);
  state.kills++; state.streak++; state.streakT = CFG.streakWindow;
  const base = e.boss ? CFG.bossScore : e.ground ? CFG.shipScore : e.ace ? CFG.aceScore : CFG.killScore;
  state.score += (base + (byMissile ? 0 : CFG.gunBonus)) * (1 + (state.streak - 1) * CFG.streakStep);
  events.push({ type: "kill", x: e.x, y: e.y, z: e.z, ace: e.ace, boss: e.boss, ground: e.ground, byMissile, score: Math.round((base + (byMissile ? 0 : CFG.gunBonus)) * (1 + (state.streak - 1) * CFG.streakStep)) });
  if (state.phase === "playing") dropPickup(state, e);
  if (hostileCount(state) > 0) return;
  const mission = MISSIONS[state.mission];
  if (mission && state.wave >= mission.waves.length) {
    state.phase = "won"; state.score += CFG.missionBonus; state.player.lock = -1;
    state.stars = starsFor(state.player.hull, state.tune.hull);
    events.push({ type: "won", mission: state.mission, stars: state.stars });
  } else { state.pause = CFG.waveDelay; events.push({ type: "clear" }); }
}

function damagePlayer(state, amount, events) {
  if (state.phase !== "playing") return;
  const p = state.player; p.hull -= amount; p.hurtT = 0; p.dmgT = 0; state.streak = 0;
  events.push({ type: "hurt" });
  if (p.hull <= 0) { p.hull = 0; state.phase = "over"; events.push({ type: "over", x: p.x, y: p.y, z: p.z }); }
}

// Nearest-to-nose enemy inside the lock cone and range, or -1. Also reports its angle off the nose and distance.
function pickTarget(state, out) {
  const p = state.player; let best = -1, bestA = CFG.lockCone, bestD = 0;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i]; if (!e.alive) continue;
    const dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z, d = Math.hypot(dx, dy, dz) || 1; if (d > CFG.lockRange) continue;
    const a = Math.acos(clamp((p.fx * dx + p.fy * dy + p.fz * dz) / d, -1, 1));
    if (a < bestA) { bestA = a; best = i; bestD = d; }
  }
  out.angle = bestA; out.dist = bestD; return best;
}

const target = { angle: 0, dist: 0 };

// Ships hold a slow course, turn away from shoals, and throw flak bursts at the player when in range.
function stepShip(state, e, dt, rng, playing) {
  const p = state.player;
  if (terrainHeight(e.x + e.fx * 60, e.z + e.fz * 60) > -4 || Math.hypot(e.x, e.z) > CFG.arenaRadius + 200) {
    const a = Math.atan2(e.fz, e.fx) + 0.7 * dt; e.fx = Math.cos(a); e.fz = Math.sin(a);
  }
  e.x += e.fx * e.speed * dt; e.z += e.fz * e.speed * dt; e.y = CFG.shipY; e.fy = 0; e.bank = 0;
  const tx = p.x - e.x, ty = p.y - e.y, tz = p.z - e.z, dist = Math.hypot(tx, ty, tz) || 1;
  if (!playing || dist > CFG.flakRange) return;
  e.fireT -= dt; if (e.fireT > 0) return;
  const lead = dist / CFG.enemyBulletSpeed;
  let ax = tx + p.fx * p.speed * lead + (rng() - 0.5) * 30, ay = ty + p.fy * p.speed * lead + (rng() - 0.5) * 30, az = tz + p.fz * p.speed * lead + (rng() - 0.5) * 30;
  const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
  shoot(state, e.x, e.y + 5, e.z, ax, ay, az, CFG.enemyBulletSpeed, true);
  e.burst++; e.fireT = e.burst % CFG.flakBurst === 0 ? 1.3 + rng() * 0.9 : 0.14;
}

export function stepGame(state, input, dt) {
  const events = [], rng = makeRng(state), p = state.player, tune = state.tune, playing = state.phase === "playing";
  state.t += dt;
  // long frames are simulated in slices so shots cannot skip over a target
  if (dt > 0.05) { let left = dt - 0.05, out = stepGame(state, input, 0.05).events; state.t -= 0.05; while (left > 1e-6) { const d = Math.min(0.05, left); out = out.concat(stepGame(state, { ...input, missile: false }, d).events); state.t -= d; left -= d; } return { state, events: out }; }

  // --- player ---
  if (state.phase !== "over") {
    let ix = playing ? clamp(input.ix || 0, -1, 1) : 0.28, iy = playing ? clamp(input.iy || 0, -1, 1) : 0;
    const dead = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - CFG.deadZone) / (1 - CFG.deadZone);
    ix = dead(ix); iy = dead(iy);
    if (playing && p.lock >= 0 && state.enemies[p.lock].alive) {   // aim pull
      const e = state.enemies[p.lock], dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z, ey = wrap(Math.atan2(dx, -dz) - p.yaw), ep = Math.atan2(dy, Math.hypot(dx, dz)) - p.pitch;
      if (Math.abs(ey) < CFG.aimPullCone && Math.abs(ep) < CFG.aimPullCone) { ix += clamp(ey * CFG.aimPullGain, -CFG.aimPullMax, CFG.aimPullMax); iy -= clamp(ep * CFG.aimPullGain, -CFG.aimPullMax, CFG.aimPullMax); }
    }
    const rad = Math.hypot(p.x, p.z);
    if (rad > CFG.arenaRadius) ix = clamp(ix + Math.sign(wrap(Math.atan2(-p.x, p.z) - p.yaw)) * clamp((rad - CFG.arenaRadius) / 150, 0, 1.5), -1.5, 1.5);
    p.yaw += ix * tune.yawRate * dt; p.pitch = clamp(p.pitch - iy * tune.pitchRate * dt, -CFG.pitchLimit, CFG.pitchLimit);
    // near the floor or ceiling the nose is eased level rather than stopped dead
    if (p.y < CFG.minAltitude + 40 && p.pitch < 0) p.pitch += (0.02 - p.pitch) * Math.min(1, dt * 4 * (1 - (p.y - CFG.minAltitude) / 40));
    if (p.y > CFG.maxAltitude - 40 && p.pitch > 0) p.pitch += (-0.02 - p.pitch) * Math.min(1, dt * 4 * (1 - (CFG.maxAltitude - p.y) / 40));
    p.bank += (ix * 1.05 - p.bank) * Math.min(1, dt * 5);
    p.speed += ((playing && input.boost ? tune.boost : tune.speed) - p.speed) * Math.min(1, dt * 2.5);
    p.fx = Math.sin(p.yaw) * Math.cos(p.pitch); p.fy = Math.sin(p.pitch); p.fz = -Math.cos(p.yaw) * Math.cos(p.pitch);
    p.x += p.fx * p.speed * dt; p.y = clamp(p.y + p.fy * p.speed * dt, CFG.minAltitude, CFG.maxAltitude); p.z += p.fz * p.speed * dt;
  } else {
    p.bank += dt * 0.9; p.pitch = Math.max(-1.1, p.pitch - dt * 0.35); p.y = Math.max(8, p.y - dt * 30);
  }
  p.hurtT += dt; p.dmgT += dt;

  if (playing) {
    if (p.hurtT > CFG.repairDelay) p.hull = Math.min(tune.hull, p.hull + CFG.repairRate * dt);
    if (p.missiles < CFG.missiles) { p.reloadT += dt; if (p.reloadT >= CFG.missileReload) { p.reloadT = 0; p.missiles++; } }
    const best = pickTarget(state, target);
    if (best !== p.lock) { p.lock = best; p.lockT = 0; }
    else if (best >= 0) {
      const was = p.lockT; p.lockT = Math.min(CFG.lockTime, p.lockT + dt); p.tickT -= dt;
      if (p.lockT >= CFG.lockTime) { if (was < CFG.lockTime) events.push({ type: "locked" }); }
      else if (p.tickT <= 0) { p.tickT = 0.16; events.push({ type: "lockTick" }); }
    }
    // guns: held trigger, or on their own once a target is under the cross
    p.fireT -= dt;
    const auto = best >= 0 && target.angle < CFG.autoFireCone && target.dist < CFG.gunRange;
    if ((input.fire || auto) && p.fireT <= 0) {
      p.fireT = 1 / tune.gunRate; p.gunSide = -p.gunSide;
      const rl = Math.hypot(p.fz, p.fx) || 1, mx = p.x + p.fx * 5 + (-p.fz / rl) * p.gunSide * 2.6, my = p.y + p.fy * 5, mz = p.z + p.fz * 5 + (p.fx / rl) * p.gunSide * 2.6;
      let dx = p.fx, dy = p.fy, dz = p.fz;
      if (auto) { const e = state.enemies[best], lead = target.dist / CFG.bulletSpeed; dx = e.x + e.fx * e.speed * lead - mx; dy = e.y + e.fy * e.speed * lead - my; dz = e.z + e.fz * e.speed * lead - mz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; }
      shoot(state, mx, my, mz, dx, dy, dz, CFG.bulletSpeed, false); events.push({ type: "gun" });
    }
    if (input.missile) {
      const m = state.missiles.find((q) => !q.alive);
      if (p.missiles <= 0 || p.lock < 0 || p.lockT < CFG.lockTime || !m) events.push({ type: "noLock" });
      else { Object.assign(m, { alive: true, x: p.x + p.fx * 4, y: p.y + p.fy * 4 - 1.5, z: p.z + p.fz * 4, fx: p.fx, fy: p.fy, fz: p.fz, target: p.lock, life: CFG.missileLife, speed: p.speed + 30 }); p.missiles--; p.lockT = 0; events.push({ type: "missile" }); }
    }
    if (state.streakT > 0) state.streakT -= dt; else state.streak = 0;
    if (p.overT > 0) p.overT = Math.max(0, p.overT - dt);
    if (state.pause > 0) { state.pause -= dt; if (state.pause <= 0) spawnWave(state, rng, events); }
  }

  // --- pickups: drift down a little, expire, and are taken by flying through them ---
  for (const k of state.pickups) {
    if (!k.alive) continue;
    k.life -= dt; if (k.life <= 0) { k.alive = false; continue; }
    if (k.y > CFG.minAltitude + 10) k.y -= dt * 4;
    if (!playing || Math.hypot(k.x - p.x, k.y - p.y, k.z - p.z) > CFG.pickupRadius) continue;
    k.alive = false;
    if (k.kind === "repair") p.hull = Math.min(tune.hull, p.hull + CFG.repairPickup);
    else if (k.kind === "missiles") p.missiles = Math.min(CFG.missiles, p.missiles + CFG.missilePickup);
    else p.overT = CFG.overdriveTime;
    events.push({ type: "pickup", kind: k.kind, x: k.x, y: k.y, z: k.z });
  }

  // --- enemies ---
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.ground) { stepShip(state, e, dt, rng, playing); continue; }
    const dist = updateEnemy(state, e, dt, rng);
    e.bank += (steerToward(e, e.dx, e.dy, e.dz, e.turn, dt) * 1.1 - e.bank) * Math.min(1, dt * 4);
    e.x += e.fx * e.speed * dt; e.y = clamp(e.y + e.fy * e.speed * dt, CFG.minAltitude, CFG.maxAltitude); e.z += e.fz * e.speed * dt;
    if (playing && e.mode === "attack") {
      e.fireT -= dt;
      let ax = e.lx - e.x, ay = e.ly - e.y, az = e.lz - e.z; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
      if (e.fireT <= 0 && dist < CFG.enemyFireRange && Math.acos(clamp(e.fx * ax + e.fy * ay + e.fz * az, -1, 1)) < CFG.enemyFireCone) {
        ax += (rng() - 0.5) * 0.05; ay += (rng() - 0.5) * 0.05; az += (rng() - 0.5) * 0.05; const n = Math.hypot(ax, ay, az) || 1;
        shoot(state, e.x + e.fx * 5, e.y + e.fy * 5, e.z + e.fz * 5, ax / n, ay / n, az / n, CFG.enemyBulletSpeed, true);
        e.burst++; e.fireT = e.burst % (e.boss ? CFG.bossBurst : CFG.enemyBurst) === 0 ? 1.1 + rng() * 0.8 : 0.12;
      }
    }
    if (playing && dist < 8) { damagePlayer(state, CFG.ramDamage, events); damageEnemy(state, e, 999, false, events); }
  }

  // --- shots ---
  for (const b of state.bullets) {
    if (!b.alive) continue;
    b.life -= dt; if (b.life <= 0) { b.alive = false; continue; }
    const ox = b.x, oy = b.y, oz = b.z; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const mx = (ox + b.x) / 2, my = (oy + b.y) / 2, mz = (oz + b.z) / 2;
    const near = (o, r2) => Math.min((o.x - mx) ** 2 + (o.y - my) ** 2 + (o.z - mz) ** 2, (o.x - b.x) ** 2 + (o.y - b.y) ** 2 + (o.z - b.z) ** 2) < r2;
    if (!b.hostile) { for (const e of state.enemies) if (e.alive && near(e, e.boss ? 120 : e.ground ? 110 : e.ace ? 64 : 49)) { b.alive = false; damageEnemy(state, e, CFG.gunDamage * (p.overT > 0 ? CFG.overdriveDamage : 1) * (state.mod === "glass" ? 2 : 1), false, events); break; } }
    else if (state.phase === "playing" && near(p, 14)) {
      b.alive = false; // bearing of the shooter relative to the nose: 0 ahead, positive to the right
      p.dmgAngle = Math.atan2(-(b.vx * Math.cos(p.yaw) + b.vz * Math.sin(p.yaw)), b.vz * Math.cos(p.yaw) - b.vx * Math.sin(p.yaw));
      damagePlayer(state, CFG.enemyDamage * (state.mod === "glass" ? 2 : 1), events);
    }
  }
  for (const m of state.missiles) {
    if (!m.alive) continue;
    m.life -= dt; m.speed = Math.min(CFG.missileSpeed, m.speed + 220 * dt);
    const e = m.target >= 0 ? state.enemies[m.target] : null;
    if (e && e.alive) {
      const dist = Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) || 1, lead = dist / m.speed;
      let dx = e.x + e.fx * e.speed * lead - m.x, dy = e.y + e.fy * e.speed * lead - m.y, dz = e.z + e.fz * e.speed * lead - m.z; const l = Math.hypot(dx, dy, dz) || 1;
      steerToward(m, dx / l, dy / l, dz / l, CFG.missileTurn, dt);
      if (dist < 11) { damageEnemy(state, e, CFG.missileDamage, true, events); m.life = 0; }
    }
    m.x += m.fx * m.speed * dt; m.y += m.fy * m.speed * dt; m.z += m.fz * m.speed * dt;
    if (m.life <= 0) { m.alive = false; events.push({ type: "missileEnd", x: m.x, y: m.y, z: m.z }); }
  }
  return { state, events };
}
