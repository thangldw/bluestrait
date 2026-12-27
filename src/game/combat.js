// The player's defensive moves and what they defend against: barrel rolls, flares, hostile missiles and Focus (slow time).
// Pure, like the rest of the simulation; model.js calls in here every step.
import { CFG } from "./config.js";
import { AIRCRAFT } from "./aircraft.js";
import { steerToward } from "./ai.js";

export const MAX_THREATS = 5;

// attackers: how many fighters press home an attack at once. damage: hits on the player. missiles: how often they are fired.
export const DIFFICULTIES = {
  recruit: { attackers: 1, damage: 0.6, missiles: 0.55, score: 0.8 },
  pilot: { attackers: 2, damage: 1, missiles: 1, score: 1 },
  ace: { attackers: 3, damage: 1.35, missiles: 1.6, score: 1.5 },
};
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES);
export const rulesFor = (id) => { const known = Object.hasOwn(DIFFICULTIES, id ?? "") ? id : "pilot"; return { id: known, ...DIFFICULTIES[known] }; };

// Eras with guided missiles; piston aircraft and the first jets fight with guns alone.
export const hasGuided = (era) => era !== "ww2" && era !== "korea";
export const newThreat = () => ({ alive: false, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, speed: 0, life: 0, decoyed: false, tx: 0, ty: 0, tz: 0 });

export const defenceState = (tune) => ({ rollT: 0, rollDir: 1, rollCd: 0, flares: tune.flares, flareT: 0, flareReload: 0, focus: 0, focusT: 0 });

// How fast the world runs: the loop scales its time step by this while Focus is on.
export const timeScale = (state) => (state.phase === "playing" && state.player.focusT > 0 ? CFG.focusScale : 1);

export function addFocus(state, amount) {
  const p = state.player; if (p.focusT > 0) return;
  p.focus = Math.min(1, p.focus + amount);
}

export function launchThreat(state, from, events) {
  const m = state.threats.find((q) => !q.alive), p = state.player; if (!m) return false;
  const dx = p.x - from.x, dy = p.y - from.y, dz = p.z - from.z, l = Math.hypot(dx, dy, dz) || 1;
  Object.assign(m, { alive: true, decoyed: false, x: from.x + (dx / l) * 6, y: from.y - 1.5, z: from.z + (dz / l) * 6, fx: dx / l, fy: dy / l, fz: dz / l, speed: 90, life: CFG.threatLife });
  events.push({ type: "inbound", x: m.x, y: m.y, z: m.z });
  return true;
}

// Aces and flagships carry missiles; ordinary fighters do from the second mission of a campaign or Survival wave 3.
export function maybeLaunch(state, e, dist, dt, rng, armed, events) {
  if (e.boss && !e.rage && e.hp < e.max * 0.5) {
    e.rage = true; e.speed *= 1.12; e.missileT = 0.4;
    events.push({ type: "rage", x: e.x, y: e.y, z: e.z });
  }
  if (!hasGuided(AIRCRAFT[e.type].era) || !hasGuided(state.tune.era) || !(e.ace || e.boss || armed)) return;
  e.missileT -= dt * state.rules.missiles;
  if (e.missileT > 0 || dist < CFG.threatMin || dist > CFG.threatMax) return;
  const p = state.player, nose = ((p.x - e.x) * e.fx + (p.y - e.y) * e.fy + (p.z - e.z) * e.fz) / dist;
  if (nose < 0.9 || state.threats.filter((m) => m.alive && !m.decoyed).length >= state.rules.attackers) return;
  if (launchThreat(state, e, events)) e.missileT = (e.boss ? (e.rage ? 4 : 7) : e.ace ? 9 : 15) + rng() * 5;
}

function decoy(m, x, y, z) { Object.assign(m, { decoyed: true, tx: x, ty: y, tz: z, life: Math.min(m.life, 1.6) }); }

// Rolls, flares and Focus. Returns nothing; pushes "roll", "dodge", "flare", "decoy" and "focus" events.
export function stepDefence(state, input, steer, dt, events) {
  const p = state.player, tune = state.tune;
  p.rollCd = Math.max(0, p.rollCd - dt); p.flareT = Math.max(0, p.flareT - dt); p.focusT = Math.max(0, p.focusT - dt);
  if (p.rollT > 0) {
    p.rollT = Math.max(0, p.rollT - dt);
    const side = Math.sin(Math.PI * (1 - p.rollT / CFG.rollTime)) * CFG.rollSlide * p.rollDir * dt;
    p.x += Math.cos(p.yaw) * side; p.z += Math.sin(p.yaw) * side;
  }
  if (input.roll && p.rollT <= 0 && p.rollCd <= 0) {
    p.rollT = CFG.rollTime; p.rollCd = CFG.rollCooldown;
    p.rollDir = input.roll === -1 || input.roll === 1 ? input.roll : Math.abs(steer) > 0.05 ? Math.sign(steer) : -p.rollDir;
    events.push({ type: "roll", dir: p.rollDir });
    // rolling at the last moment throws a missile off for good
    const close = state.threats.filter((m) => m.alive && !m.decoyed && Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z) < CFG.dodgeRange);
    if (close.length) {
      for (const m of close) decoy(m, m.x + m.fx * 900, m.y + m.fy * 900 - 60, m.z + m.fz * 900);
      const score = Math.round(CFG.dodgeScore * close.length * state.rules.score);
      state.score += score; state.dodges += close.length; addFocus(state, CFG.focusDodge);
      events.push({ type: "dodge", x: p.x, y: p.y, z: p.z, score });
    }
  }
  if (p.flares < tune.flares) { p.flareReload += dt; if (p.flareReload >= CFG.flareReload) { p.flareReload = 0; p.flares++; } }
  if (input.flare && tune.flares) {
    if (p.flares > 0 && p.flareT <= 0) { p.flares--; p.flareT = CFG.flareTime; events.push({ type: "flare", x: p.x, y: p.y, z: p.z }); }
    else if (p.flares <= 0) events.push({ type: "noLock" });
  }
  if (p.flareT > 0) for (const m of state.threats) {
    if (!m.alive || m.decoyed || Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z) > CFG.flareRange) continue;
    decoy(m, p.x - p.fx * 60, p.y - 50, p.z - p.fz * 60); events.push({ type: "decoy", x: m.x, y: m.y, z: m.z });
  }
  if (input.focus && p.focus >= 1) { p.focus = 0; p.focusT = CFG.focusTime; events.push({ type: "focus" }); }
}

// Hostile missiles in flight. `hurt(amount)` applies damage to the player.
export function stepThreats(state, dt, events, hurt) {
  const p = state.player;
  for (const m of state.threats) {
    if (!m.alive) continue;
    m.life -= dt; m.speed = Math.min(CFG.threatSpeed, m.speed + 130 * dt);
    const gx = m.decoyed ? m.tx : p.x, gy = m.decoyed ? m.ty : p.y, gz = m.decoyed ? m.tz : p.z;
    const dx = gx - m.x, dy = gy - m.y, dz = gz - m.z, dist = Math.hypot(dx, dy, dz) || 1;
    steerToward(m, dx / dist, dy / dist, dz / dist, CFG.threatTurn, dt);
    m.x += m.fx * m.speed * dt; m.y += m.fy * m.speed * dt; m.z += m.fz * m.speed * dt;
    if (!m.decoyed && dist < CFG.threatRadius && state.phase === "playing" && p.rollT <= 0) {
      m.alive = false; events.push({ type: "missileEnd", x: m.x, y: m.y, z: m.z });
      p.dmgAngle = Math.atan2(-(m.fx * Math.cos(p.yaw) + m.fz * Math.sin(p.yaw)), m.fz * Math.cos(p.yaw) - m.fx * Math.sin(p.yaw));
      hurt(CFG.threatDamage); continue;
    }
    if (m.life <= 0 || m.y < 2) { m.alive = false; events.push({ type: "missileEnd", x: m.x, y: m.y, z: m.z }); }
  }
}

// The nearest missile still after the player, or null: { dist, angle } with angle 0 dead ahead, positive to the right.
export function nearestThreat(state) {
  const p = state.player; let best = null;
  for (const m of state.threats) {
    if (!m.alive || m.decoyed) continue;
    const dx = m.x - p.x, dz = m.z - p.z, dist = Math.hypot(dx, m.y - p.y, dz);
    if (!best || dist < best.dist) best = { dist, angle: Math.atan2(dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw), dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) };
  }
  return best;
}
