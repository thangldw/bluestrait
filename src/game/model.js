import { CFG } from "./config.js";
import { AIRCRAFT, BOMBER_IDS } from "./aircraft.js";
import { steerToward, updateEnemy } from "./ai.js";
import { CAMPAIGNS, MISSIONS, campaignOf, tierOf } from "./missions.js";
import { setTheatre, terrainHeight } from "./terrain.js";
import { MAX_THREATS, addFocus, defenceState, hasGuided, maybeLaunch, newThreat, rulesFor, stepDefence, stepThreats } from "./combat.js";
import { newAlly, stepAlly } from "./ally.js";
import { LESSONS, newTraining, stepTraining } from "./training.js";

export const MAX_BULLETS = 420;
export const MAX_MISSILES = 6;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// 1940s aircraft fly slower; they carry bombs (if any) instead of missiles and have no radar lock.
const lvl = (v) => Math.min(5, Math.max(0, Math.floor(Number(v) || 0)));
// `up`: workshop upgrade levels { engine, armor, guns }, 0-5 each.
function tuneFor(aircraftId, up = null) {
  // eras: modern jets 1; "future" faster; "korea"/"ww2" have no missiles; "ww2" may carry bombs instead
  const a = AIRCRAFT[aircraftId], s = a.stats, k = CFG.eraSpeeds[a.era] ?? 1, bombs = a.bombs || 0;
  const missiles = bombs || (a.missiles ?? (a.era === "ww2" || a.era === "korea" ? 0 : CFG.missiles));
  const t = { speed: (CFG.baseSpeed + CFG.speedPerAgility * s.agility) * k, boost: (CFG.baseBoost + CFG.boostPerAgility * s.agility) * k,
    yawRate: CFG.yawRate * s.agility, pitchRate: CFG.pitchRate * s.agility, hull: s.hull, gunRate: CFG.gunRate * s.guns,
    era: a.era || "jet", bombs, missiles, radar: missiles > 0 && !bombs, flares: hasGuided(a.era) ? CFG.flares : 0, gunDmg: 1 + 0.08 * lvl(up?.guns) };
  t.speed *= 1 + 0.04 * lvl(up?.engine); t.boost *= 1 + 0.04 * lvl(up?.engine); t.hull = Math.round(t.hull * (1 + 0.08 * lvl(up?.armor)));
  return t;
}
function makeRng(state) {
  return () => { state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0; return state.seed / 4294967296; };
}
function newPlayer(tune) {
  return { x: 0, y: 210, z: 520, fx: 0, fy: 0, fz: -1, yaw: 0, pitch: 0, bank: 0, speed: tune.speed, hull: tune.hull, missiles: tune.missiles, reloadT: 0, fireT: 0, gunSide: 1,
    lock: -1, lockT: 0, tickT: 0, hurtT: 99, dmgAngle: 0, dmgT: 99, overT: 0, steadyT: 0, ...defenceState(tune) };
}
const newEnemy = (i) => ({ alive: false, type: i % 4, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, dx: 0, dy: 0, dz: 1, wx: 0, wy: 200, wz: 0, bx: 1, by: 0, bz: 0, lx: 0, ly: 0, lz: 0,
  speed: CFG.enemy.speed, turn: CFG.enemy.turn, hp: 0, max: 1, ace: false, ground: false, boss: false, carrier: false, decor: false, bomber: false, mode: "flank", modeT: 0, fireT: 1, missileT: 9, rage: false, drone: false, missileOnly: false, burst: 0, bank: 0, phase: i * 1.7 });

export function createGameState(seed, aircraftId = 0) {
  const tune = tuneFor(aircraftId);
  setTheatre("strait");
  const state = { phase: "title", seed: (seed >>> 0) || 1, t: 0, aircraftId, tune, mission: -1, campaign: "strait", theatre: "strait", timeOfDay: "day", goalT: 0, leaked: 0, reason: null, wave: 0, waveSize: 0, pause: 0, score: 0, kills: 0, streak: 0, streakT: 0, attackers: 0,
    rules: rulesFor("pilot"), ally: null, training: null, dodges: 0, shots: 0, hits: 0, threats: Array.from({ length: MAX_THREATS }, newThreat),
    player: newPlayer(tune), enemies: Array.from({ length: CFG.maxEnemies }, (_, i) => newEnemy(i)),
    bullets: Array.from({ length: MAX_BULLETS }, () => ({ alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, hostile: false, ally: false })), bulletNext: 0,
    missiles: Array.from({ length: MAX_MISSILES }, () => ({ alive: false, bomb: false, vx: 0, vy: 0, vz: 0, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1, target: -1, life: 0, speed: 0 })),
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
// `opts`: difficulty (combat.js), ally (Pip flies along) and training (Flight School instead of waves).
export function startRun(state, aircraftId = state.aircraftId, mission = -1, mod = null, upgrades = null, opts = {}) {
  const tune = tuneFor(aircraftId, upgrades), m = MISSIONS[mission] ? mission : -1, camp = m >= 0 ? campaignOf(m) : CAMPAIGNS[0];
  Object.assign(state, { phase: "playing", t: 0, aircraftId, tune, mission: m, mod: m >= 0 ? null : mod, campaign: camp.id, theatre: setTheatre((m >= 0 && MISSIONS[m].theatre) || camp.theatre), timeOfDay: (m >= 0 && (MISSIONS[m].time || camp.time)) || "day", goalT: 0, leaked: 0, reason: null, wave: 0, waveSize: 0, pause: 1.2, score: 0, kills: 0, streak: 0, streakT: 0, attackers: 0, player: newPlayer(tune), dodges: 0, shots: 0, hits: 0,
    rules: rulesFor(opts.difficulty), training: opts.training ? newTraining() : null });
  state.ally = opts.ally && !opts.training && !MISSIONS[m]?.duel ? newAlly(state.player, tune) : null;
  for (const e of state.enemies) { e.alive = false; e.drone = false; }
  for (const m of state.threats) m.alive = false;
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
  const armed = state.tune.missiles > 0, kind = p.hull < state.tune.hull * 0.6 ? "repair" : armed && p.missiles < Math.min(2, state.tune.missiles) ? "missiles" : "overdrive";
  Object.assign(slot, { alive: true, kind, x: e.x, y: e.ground ? CFG.shipY + CFG.pickupY : e.y, z: e.z, life: CFG.pickupLife });
}

// Decor carriers are there to be found, not sunk, so they never count.
export const hostileCount = (state) => state.enemies.reduce((n, e) => n + (e.alive && !e.decor ? 1 : 0), 0);
const eraK = (state) => MISSIONS[state.mission]?.speed ?? CAMPAIGNS.find((c) => c.id === state.campaign)?.speed ?? 1;

// Where a bomber stream starts: about 1150 out from its target, from the enemy's side (negative z), inside the arena.
function bomberStart(t, rng, k) {
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35 + (rng() - 0.5) * 0.3, x = t.x + Math.cos(a) * 1150, z = t.z + Math.sin(a) * 1150;
    if (Math.hypot(x, z) < 1750) return { x: x + (k % 3 - 1) * 40, z: z + Math.floor(k / 3) * 45 };
  }
  return { x: t.x * -0.5, z: t.z - 1150 };
}

function spawnWave(state, rng, events) {
  const p = state.player, mission = MISSIONS[state.mission], camp = CAMPAIGNS.find((c) => c.id === state.campaign) || CAMPAIGNS[0], k = eraK(state);
  let spec;
  if (mission) {
    spec = mission.waves[state.wave];
    if (!spec && mission.goal?.type === "timer") { const last = mission.waves[mission.waves.length - 1]; spec = { air: last.air || 2, aces: last.aces || 0 }; }   // keep coming until time is up
    if (!spec) return;
  } else {
    const mod = state.mod, n = Math.min(CFG.maxEnemies, state.wave + (mod === "swarm" ? 4 : 2)), aces = mod === "aces" ? n : Math.min(n, Math.floor(state.wave / 2));
    const ships = mod === "flak" ? Math.min(2, CFG.maxEnemies - n) : 0;
    spec = { air: n - aces - ships, aces, ships };
    if (spec.air < 0) { spec.aces += spec.air; spec.air = 0; }
  }
  const kinds = [...Array(spec.boss || 0).fill("boss"), ...Array(spec.carriers || 0).fill("carrier"), ...Array(spec.bombers || 0).fill("bomber"), ...Array(spec.aces || 0).fill("ace"), ...Array(spec.air || 0).fill("air"), ...Array(spec.ships || 0).fill("ship")];
  const free = state.enemies.map((e, i) => i).filter((i) => !state.enemies[i].alive).slice(0, kinds.length);
  const fleet = mission?.fleet, target = mission?.goal?.type === "target" ? mission.goal.target : null, bomberType = mission?.bomber ?? camp.bomber ?? 0;
  state.wave++; state.waveSize = free.length; state.attackers = 0;
  let nFleet = 0, nBomb = 0;
  free.forEach((slot, n) => {
    const kindName = kinds[n], e = state.enemies[slot], ground = kindName === "ship" || kindName === "carrier";
    const kind = kindName === "air" ? CFG.enemy : kindName === "bomber" ? { ...CFG.bomber, hull: AIRCRAFT[bomberType].stats.hull } : CFG[kindName];
    const fighter = mission?.fighter ?? camp.fighter, type = kindName === "bomber" ? bomberType : kindName === "boss" && camp.boss != null ? camp.boss : fighter ?? slot % 4;
    Object.assign(e, { alive: true, type, ace: kindName === "ace", boss: kindName === "boss", ground, carrier: kindName === "carrier", decor: kindName === "carrier" && Boolean(spec.decor), bomber: kindName === "bomber",
      hp: kind.hull, max: kind.hull, speed: kind.speed * (ground ? 1 : k), turn: kind.turn || 0, mode: "flank", modeT: 0, fireT: 1 + rng() * 2, missileT: 5 + rng() * 8, rage: false, drone: false, missileOnly: false, burst: 0, bank: 0 });
    if (state.mod === "swarm" && kindName === "air") { e.hp = e.max = Math.round(kind.hull * 0.6); }
    // later missions of a campaign field tougher, slightly faster enemies that open fire sooner
    // an Ace Duel's opponent: one named ace with a much tougher airframe
    if (mission?.duel && kindName === "ace") { e.hp = e.max = Math.round(e.hp * mission.duel.hull); e.name = mission.duel.name; } else e.name = null;
    if (mission && mission.campaign !== "strait" && !mission.duel && !ground) { const t = tierOf(state.mission); e.hp = e.max = Math.round(e.hp * (1 + 0.12 * t)); e.speed *= 1 + 0.025 * t; e.fireT *= 1 - 0.08 * t; }
    if (ground && fleet) {
      // a loose box formation around the fleet centre, all on the same course
      const i = nFleet++, side = (i % 2 ? 1 : -1) * Math.ceil(i / 2), c = Math.cos(fleet.heading), s = Math.sin(fleet.heading);
      const along = (i % 3) * 90 - 90, across = side * 230;
      Object.assign(e, { x: fleet.x + c * along - s * across, y: CFG.shipY, z: fleet.z + s * along + c * across, fx: c, fy: 0, fz: s });
      return;
    }
    if (ground) {
      // a patch of open sea ahead-ish of the player, well clear of the islands
      let x = 0, z = 0;
      for (let tries = 0; tries < 24; tries++) { const a = rng() * 6.283, r = 520 + rng() * 420; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; if (terrainHeight(x, z) < -8 && Math.hypot(x, z) < CFG.shipRadius) break; }
      const h = rng() * 6.283; Object.assign(e, { x, y: CFG.shipY, z, fx: Math.cos(h), fy: 0, fz: Math.sin(h) });
      return;
    }
    if (kindName === "bomber" && target) {
      const at = bomberStart(target, rng, nBomb++), dx = target.x - at.x, dz = target.z - at.z, l = Math.hypot(dx, dz) || 1;
      Object.assign(e, { x: at.x, y: (mission.bomberAlt ?? 250) + (nBomb % 3) * 14, z: at.z, fx: dx / l, fy: 0, fz: dz / l });
      return;
    }
    const a = rng() * 6.283, r = (kindName === "boss" ? 900 : 620) + rng() * 160;
    // escorts start with the bombers they protect
    const near = target && spec.bombers ? bomberStart(target, rng, n) : null;
    Object.assign(e, near ? { x: near.x + (rng() - 0.5) * 200, y: 300 + rng() * 60, z: near.z + (rng() - 0.5) * 200 }
      : { x: p.x + Math.cos(a) * r, y: clamp(p.y + (rng() - 0.5) * 160, CFG.minAltitude + 40, CFG.maxAltitude - 40), z: p.z + Math.sin(a) * r });
    const l = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z) || 1; e.fx = (p.x - e.x) / l; e.fy = (p.y - e.y) / l; e.fz = (p.z - e.z) / l;
  });
  if (state.wave > 1) { p.hull = Math.min(state.tune.hull, p.hull + CFG.waveRepair); p.missiles = state.tune.missiles; }
  events.push({ type: "wave", wave: state.wave, ships: spec.ships || 0, boss: Boolean(spec.boss), bombers: spec.bombers || 0, carriers: spec.decor ? 0 : spec.carriers || 0 });
}

function win(state, events) {
  state.phase = "won"; state.score += CFG.missionBonus; state.player.lock = -1;
  state.stars = starsFor(state.player.hull, state.tune.hull);
  events.push({ type: "won", mission: state.mission, stars: state.stars });
}

function lose(state, reason, events) {
  if (state.phase !== "playing") return;
  state.phase = "over"; state.reason = reason; state.player.lock = -1;
  events.push({ type: "over", reason, x: state.player.x, y: state.player.y, z: state.player.z });
}

// After a kill or a bomber getting through: next wave, or the mission is won.
function afterLoss(state, events) {
  if (state.phase !== "playing" || state.training || hostileCount(state) > 0) return;
  const mission = MISSIONS[state.mission];
  if (mission && state.wave >= mission.waves.length && mission.goal?.type !== "timer") win(state, events);
  else { state.pause = CFG.waveDelay; events.push({ type: "clear" }); }
}

function shoot(state, x, y, z, dx, dy, dz, speed, hostile, ally = false) {
  const b = state.bullets[state.bulletNext]; state.bulletNext = (state.bulletNext + 1) % MAX_BULLETS;
  Object.assign(b, { alive: true, x, y, z, vx: dx * speed, vy: dy * speed, vz: dz * speed, life: hostile ? 1.3 : CFG.gunRange / speed, hostile, ally });
}

function damageEnemy(state, e, amount, byMissile, events, byAlly = false) {
  if (!e.alive) return;
  events.push({ type: "hit", x: e.x, y: e.y, z: e.z, byAlly });
  if (e.decor || (e.missileOnly && !byMissile)) return;
  e.hp -= amount;
  if (e.hp > 0) return;
  e.alive = false; if (e.mode === "attack") state.attackers = Math.max(0, state.attackers - 1);
  // Pip's kills clear the sky but earn half the points and no streak
  if (!byAlly) { state.kills++; state.streak++; state.streakT = CFG.streakWindow; addFocus(state, e.ace || e.boss ? CFG.focusAce : CFG.focusKill); }
  const base = e.boss ? CFG.bossScore : e.carrier ? CFG.carrierScore : e.ground ? CFG.shipScore : e.bomber ? CFG.bomberScore : e.ace ? CFG.aceScore : CFG.killScore;
  const points = (base + (byMissile ? 0 : CFG.gunBonus)) * (byAlly ? 0.5 : 1 + (state.streak - 1) * CFG.streakStep) * state.rules.score;
  state.score += points;
  events.push({ type: "kill", x: e.x, y: e.y, z: e.z, ace: e.ace, boss: e.boss, ground: e.ground, carrier: e.carrier, bomber: e.bomber, aircraft: e.ground ? null : e.type, fx: e.fx, fy: e.fy, fz: e.fz, speed: e.speed, byMissile, byAlly, score: Math.round(points) });
  if (state.phase === "playing") dropPickup(state, e);
  afterLoss(state, events);
}

function damagePlayer(state, amount, events) {
  if (state.phase !== "playing") return;
  const p = state.player; p.hull -= amount * state.rules.damage * (p.steadyT > CFG.steadyGrace ? CFG.steadyDamage : 1); p.hurtT = 0; p.dmgT = 0; state.streak = 0;
  events.push({ type: "hurt" });
  if (p.hull <= 0) { p.hull = 0; lose(state, "shot", events); }
}

// Nearest-to-nose enemy inside the lock cone and range, or -1. Also reports its angle off the nose and distance.
function pickTarget(state, out) {
  const p = state.player; let best = -1, bestA = CFG.lockCone, bestD = 0;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i]; if (!e.alive || e.decor) continue;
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
  // (and from the edge of the arena, where the player is turned back and could not follow)
  if (terrainHeight(e.x + e.fx * 60, e.z + e.fz * 60) > -4 || (Math.hypot(e.x, e.z) > CFG.shipRadius && e.x * e.fx + e.z * e.fz > 0)) {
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

// Bombers hold formation toward the target and do not dogfight; dive bombers drop low for the last stretch.
// A rear gunner fires at the player when they sit behind. Reaching the target counts against the mission.
function stepBomber(state, e, dt, rng, playing, events) {
  const p = state.player, t = MISSIONS[state.mission]?.goal?.target;
  if (!t) { e.x += e.fx * e.speed * dt; e.z += e.fz * e.speed * dt; return; }
  const hx = t.x - e.x, hz = t.z - e.z, hd = Math.hypot(hx, hz) || 1, dive = AIRCRAFT[e.type].role === "Dive bomber";
  const alt = dive && hd < 380 ? CFG.minAltitude + 25 : MISSIONS[state.mission].bomberAlt ?? 250;
  let dx = hx / hd, dy = clamp((alt - e.y) / 140, -0.6, 0.4), dz = hz / hd; const l = Math.hypot(dx, dy, dz) || 1;
  e.bank += (steerToward(e, dx / l, dy / l, dz / l, e.turn * (hd < 200 ? 2 : 1), dt) * 0.8 - e.bank) * Math.min(1, dt * 3);
  e.x += e.fx * e.speed * dt; e.y = clamp(e.y + e.fy * e.speed * dt, CFG.minAltitude, CFG.maxAltitude); e.z += e.fz * e.speed * dt;
  if (hd < CFG.leakRadius && playing) {
    e.alive = false; state.leaked++;
    events.push({ type: "leak", x: e.x, y: e.y, z: e.z, name: t.name, leaked: state.leaked });
    const allowed = MISSIONS[state.mission].goal.allowed;
    if (state.leaked > allowed) lose(state, "target", events); else afterLoss(state, events);
    return;
  }
  const tx = p.x - e.x, ty = p.y - e.y, tz = p.z - e.z, dist = Math.hypot(tx, ty, tz) || 1;
  e.fireT -= dt;
  if (!playing || dist > CFG.gunnerRange || (e.fx * tx + e.fy * ty + e.fz * tz) / dist > -CFG.gunnerCone || e.fireT > 0) return;
  const n = (rng() - 0.5) * 0.08;
  shoot(state, e.x - e.fx * 5, e.y + 1, e.z - e.fz * 5, tx / dist + n, ty / dist + n, tz / dist - n, CFG.enemyBulletSpeed, true);
  e.burst++; e.fireT = e.burst % 4 === 0 ? CFG.gunnerPause + rng() : 0.16;
}

// Fleet centre for "near" timer goals: the decor carriers if any are afloat, else the mission's fleet position.
function fleetCentre(state, fleet) {
  let x = 0, z = 0, n = 0;
  for (const e of state.enemies) if (e.alive && e.carrier) { x += e.x; z += e.z; n++; }
  return n ? { x: x / n, z: z / n } : fleet || { x: 0, z: 0 };
}

export function stepGame(state, input, dt) {
  const events = [], rng = makeRng(state), p = state.player, tune = state.tune, playing = state.phase === "playing";
  state.t += dt;
  // long frames are simulated in slices so shots cannot skip over a target
  if (dt > 0.05) { let left = dt - 0.05, out = stepGame(state, input, 0.05).events; state.t -= 0.05; while (left > 1e-6) { const d = Math.min(0.05, left); out = out.concat(stepGame(state, { ...input, missile: false, roll: 0, flare: false, focus: false, order: false }, d).events); state.t -= d; left -= d; } return { state, events: out }; }

  // --- player ---
  let turned = 0;
  if (state.phase !== "over") {
    let ix = playing ? clamp(input.ix || 0, -1, 1) : 0.28, iy = playing ? clamp(input.iy || 0, -1, 1) : 0;
    const dead = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - CFG.deadZone) / (1 - CFG.deadZone);
    ix = dead(ix); iy = dead(iy);
    if (playing && p.lock >= 0 && state.enemies[p.lock].alive) {   // aim pull
      const e = state.enemies[p.lock], dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z, ey = wrap(Math.atan2(dx, -dz) - p.yaw), ep = Math.atan2(dy, Math.hypot(dx, dz)) - p.pitch;
      if (Math.abs(ey) < CFG.aimPullCone && Math.abs(ep) < CFG.aimPullCone) { ix += clamp(ey * CFG.aimPullGain, -CFG.aimPullMax, CFG.aimPullMax); iy -= clamp(ep * CFG.aimPullGain, -CFG.aimPullMax, CFG.aimPullMax); }
    }
    // someone who stops flying the aircraft is easy to hit; a little steering is enough to clear it
    p.steadyT = playing && Math.max(Math.abs(input.ix || 0), Math.abs(input.iy || 0)) < CFG.steadyStick ? p.steadyT + dt : 0;
    const rad = Math.hypot(p.x, p.z);
    if (rad > CFG.arenaRadius) ix = clamp(ix + Math.sign(wrap(Math.atan2(-p.x, p.z) - p.yaw)) * clamp((rad - CFG.arenaRadius) / 150, 0, 1.5), -1.5, 1.5);
    const nimble = p.focusT > 0 ? CFG.focusAgility : 1;
    turned = Math.hypot(ix * tune.yawRate, iy * tune.pitchRate) * dt;
    p.yaw += ix * tune.yawRate * nimble * dt; p.pitch = clamp(p.pitch - iy * tune.pitchRate * nimble * dt, -CFG.pitchLimit, CFG.pitchLimit);
    // near the floor or ceiling the nose is eased level rather than stopped dead
    if (p.y < CFG.minAltitude + 40 && p.pitch < 0) p.pitch += (0.02 - p.pitch) * Math.min(1, dt * 4 * (1 - (p.y - CFG.minAltitude) / 40));
    if (p.y > CFG.maxAltitude - 40 && p.pitch > 0) p.pitch += (-0.02 - p.pitch) * Math.min(1, dt * 4 * (1 - (CFG.maxAltitude - p.y) / 40));
    p.bank += (ix * 1.05 - p.bank) * Math.min(1, dt * 5);
    p.speed += ((playing && input.boost ? tune.boost : tune.speed) - p.speed) * Math.min(1, dt * 2.5);
    p.fx = Math.sin(p.yaw) * Math.cos(p.pitch); p.fy = Math.sin(p.pitch); p.fz = -Math.cos(p.yaw) * Math.cos(p.pitch);
    p.x += p.fx * p.speed * dt; p.y = clamp(p.y + p.fy * p.speed * dt, CFG.minAltitude, CFG.maxAltitude); p.z += p.fz * p.speed * dt;
    if (playing) stepDefence(state, input, ix, dt, events);
  } else {
    p.bank += dt * 0.9; p.pitch = Math.max(-1.1, p.pitch - dt * 0.35); p.y = Math.max(8, p.y - dt * 30);
  }
  p.hurtT += dt; p.dmgT += dt;

  if (playing) {
    if (p.hurtT > CFG.repairDelay) p.hull = Math.min(tune.hull, p.hull + CFG.repairRate * dt);
    if (p.missiles < tune.missiles) { p.reloadT += dt; if (p.reloadT >= (tune.bombs ? CFG.bombReload : CFG.missileReload)) { p.reloadT = 0; p.missiles++; } }
    const best = pickTarget(state, target), radar = tune.radar;
    if (best !== p.lock) { p.lock = best; p.lockT = 0; }
    else if (best >= 0 && radar) {
      const was = p.lockT; p.lockT = Math.min(CFG.lockTime, p.lockT + dt); p.tickT -= dt;
      if (p.lockT >= CFG.lockTime) { if (was < CFG.lockTime) events.push({ type: "locked" }); }
      else if (p.tickT <= 0) { p.tickT = 0.16; events.push({ type: "lockTick" }); }
    }
    // guns: held trigger, or on their own once a target is under the cross
    p.fireT -= dt;
    const auto = best >= 0 && target.angle < CFG.autoFireCone && target.dist < CFG.gunRange;
    if ((input.fire || auto) && p.fireT <= 0) {
      p.fireT = 1 / (tune.gunRate * (p.focusT > 0 ? CFG.focusAgility : 1)); state.shots++; p.gunSide = -p.gunSide;
      const rl = Math.hypot(p.fz, p.fx) || 1, mx = p.x + p.fx * 5 + (-p.fz / rl) * p.gunSide * 2.6, my = p.y + p.fy * 5, mz = p.z + p.fz * 5 + (p.fx / rl) * p.gunSide * 2.6;
      let dx = p.fx, dy = p.fy, dz = p.fz;
      if (auto) { const e = state.enemies[best], lead = target.dist / CFG.bulletSpeed; dx = e.x + e.fx * e.speed * lead - mx; dy = e.y + e.fy * e.speed * lead - my; dz = e.z + e.fz * e.speed * lead - mz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; }
      shoot(state, mx, my, mz, dx, dy, dz, CFG.bulletSpeed, false); events.push({ type: "gun" });
    }
    if (input.missile && tune.bombs) {   // dive bombing: the bomb leaves with the aircraft's velocity and falls
      const m = state.missiles.find((q) => !q.alive);
      if (p.missiles <= 0 || !m) events.push({ type: "noLock" });
      else { Object.assign(m, { alive: true, bomb: true, x: p.x, y: p.y - 2, z: p.z, fx: p.fx, fy: p.fy, fz: p.fz, vx: p.fx * p.speed, vy: p.fy * p.speed, vz: p.fz * p.speed, target: -1, life: 14, speed: p.speed }); p.missiles--; events.push({ type: "bomb" }); }
    } else if (input.missile && !radar) events.push({ type: "noLock" });
    else if (input.missile) {
      const m = state.missiles.find((q) => !q.alive);
      if (p.missiles <= 0 || p.lock < 0 || p.lockT < CFG.lockTime || !m) events.push({ type: "noLock" });
      else { Object.assign(m, { alive: true, bomb: false, x: p.x + p.fx * 4, y: p.y + p.fy * 4 - 1.5, z: p.z + p.fz * 4, fx: p.fx, fy: p.fy, fz: p.fz, target: p.lock, life: CFG.missileLife, speed: p.speed + 30 }); p.missiles--; p.lockT = 0; events.push({ type: "missile" }); }
    }
    if (state.streakT > 0) state.streakT -= dt; else state.streak = 0;
    if (p.overT > 0) p.overT = Math.max(0, p.overT - dt);
    if (state.ally && input.order) { state.ally.order = state.ally.order === "cover" ? "attack" : "cover"; state.ally.thinkT = 0; events.push({ type: "order", order: state.ally.order }); }
    if (state.pause > 0 && !state.training) { state.pause -= dt; if (state.pause <= 0) spawnWave(state, rng, events); }
    const goal = MISSIONS[state.mission]?.goal;
    if (goal?.type === "timer" && state.wave > 0) {
      const c = goal.near ? fleetCentre(state, MISSIONS[state.mission].fleet) : null;
      if (c ? Math.hypot(p.x - c.x, p.z - c.z) < goal.near : p.y < goal.below) state.goalT += dt;
      if (state.goalT >= goal.seconds) { state.goalT = goal.seconds; win(state, events); }
    }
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

  if (playing) stepAlly(state, dt, rng, (x, y, z, dx, dy, dz) => shoot(state, x, y, z, dx, dy, dz, CFG.bulletSpeed, false, true));
  const armed = MISSIONS[state.mission] ? !MISSIONS[state.mission].duel && tierOf(state.mission) >= 1 : state.wave >= 3;

  // --- enemies ---
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.ground) { stepShip(state, e, dt, rng, playing); continue; }
    if (e.bomber) { stepBomber(state, e, dt, rng, playing, events); if (e.alive && playing && Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z) < 8) { damagePlayer(state, CFG.ramDamage, events); damageEnemy(state, e, 999, false, events); } continue; }
    if (e.drone) {   // a Flight School target: a gentle circle, no guns
      e.bank += (steerToward(e, e.fx - e.fz * 0.3, 0, e.fz + e.fx * 0.3, e.turn * 0.4, dt) - e.bank) * Math.min(1, dt * 3);
      e.x += e.fx * e.speed * dt; e.z += e.fz * e.speed * dt; continue;
    }
    const dist = updateEnemy(state, e, dt, rng);
    if (playing) maybeLaunch(state, e, dist, dt, rng, armed, events);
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
    if (!b.hostile) { for (const e of state.enemies) if (e.alive && near(e, e.carrier ? 900 : e.boss ? 120 : e.ground ? 110 : e.ace ? 64 : 49)) { b.alive = false; if (b.ally) damageEnemy(state, e, CFG.allyDamage, false, events, true); else state.hits++, damageEnemy(state, e, CFG.gunDamage * state.tune.gunDmg * (p.overT > 0 ? CFG.overdriveDamage : 1) * (state.mod === "glass" ? 2 : 1) * (e.carrier ? CFG.carrierGunFactor : 1), false, events); break; } }
    else if (state.phase === "playing" && p.rollT <= 0 && near(p, 14)) {
      b.alive = false; // bearing of the shooter relative to the nose: 0 ahead, positive to the right
      p.dmgAngle = Math.atan2(-(b.vx * Math.cos(p.yaw) + b.vz * Math.sin(p.yaw)), b.vz * Math.cos(p.yaw) - b.vx * Math.sin(p.yaw));
      damagePlayer(state, CFG.enemyDamage * (state.mod === "glass" ? 2 : 1), events);
    }
  }
  stepThreats(state, dt, events, (amount) => damagePlayer(state, amount * (state.mod === "glass" ? 2 : 1), events));
  for (const m of state.missiles) {
    if (!m.alive) continue;
    if (m.bomb) {
      m.life -= dt; m.vy -= CFG.bombGravity * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
      const sp = Math.hypot(m.vx, m.vy, m.vz) || 1; m.fx = m.vx / sp; m.fy = m.vy / sp; m.fz = m.vz / sp;
      if (m.y <= CFG.shipY + 2 || m.life <= 0) {
        m.alive = false; let hitShip = false;
        for (const e of state.enemies) if (e.alive && e.ground && Math.hypot(e.x - m.x, e.z - m.z) < (e.carrier ? CFG.bombRadius : CFG.bombRadius * 0.6)) { damageEnemy(state, e, CFG.bombDamage, true, events); hitShip = true; break; }
        events.push({ type: "bombEnd", hit: hitShip, x: m.x, y: Math.max(1, m.y), z: m.z });
      }
      continue;
    }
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
  if (state.training && state.phase === "playing" && stepTraining(state, input, turned, dt, events)) { state.phase = "won"; state.stars = 0; events.push({ type: "won", mission: -1, stars: 0, training: true }); }
  return { state, events };
}
export { LESSONS };
