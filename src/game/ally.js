// Pip in the air: a wingman who flies with the player and takes one of two orders. Pure.
//   "cover"   stays close and goes after whoever is attacking the player
//   "attack"  goes after the player's target, or the nearest enemy
// Enemies only ever go for the player, so Pip cannot be shot down and never needs protecting.
import { CFG } from "./config.js";
import { steerToward } from "./ai.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function newAlly(player, tune) {
  return { x: player.x + 34, y: player.y + 4, z: player.z + 26, fx: 0, fy: 0, fz: -1, bank: 0, speed: tune.speed, target: -1, thinkT: 0, fireT: 0, burst: 0, side: 1, order: "cover" };
}

function chooseTarget(state, a) {
  const p = state.player; let best = -1, bestD = Infinity;
  if (a.order === "attack" && p.lock >= 0 && state.enemies[p.lock].alive && !state.enemies[p.lock].ground) return p.lock;
  state.enemies.forEach((e, i) => {
    if (!e.alive || e.ground || e.decor || (a.order === "cover" && e.mode !== "attack")) return;
    const from = a.order === "cover" ? p : a, d = Math.hypot(e.x - from.x, e.y - from.y, e.z - from.z) * (e.mode === "attack" ? 0.5 : 1);
    if (d < bestD && (a.order === "attack" || d < 480)) { best = i; bestD = d; }
  });
  return best;
}

// `shoot(x, y, z, dx, dy, dz)` puts one of Pip's rounds in the air.
export function stepAlly(state, dt, rng, shoot) {
  const a = state.ally, p = state.player; if (!a) return;
  a.thinkT -= dt;
  if (a.thinkT <= 0 || (a.target >= 0 && !state.enemies[a.target].alive)) { a.thinkT = 1; a.target = chooseTarget(state, a); }
  const e = a.target >= 0 ? state.enemies[a.target] : null, rl = Math.hypot(p.fx, p.fz) || 1;
  let gx, gy, gz, want;
  if (e) {
    const d = Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z), lead = d / CFG.bulletSpeed;
    gx = e.x + e.fx * e.speed * lead; gy = e.y + e.fy * e.speed * lead; gz = e.z + e.fz * e.speed * lead;
    if (d < 60) { gx += a.fz * 160; gy += 60; gz -= a.fx * 160; }   // break off instead of ramming
    want = d > 260 ? state.tune.boost : clamp(e.speed * 1.05, state.tune.speed * 0.7, state.tune.boost);
  } else {   // loose formation off the player's right wing
    gx = p.x + p.fx * 30 - (p.fz / rl) * 36; gy = p.y + 5; gz = p.z + p.fz * 30 + (p.fx / rl) * 36;
    const behind = (gx - a.x) * p.fx + (gz - a.z) * p.fz; want = clamp(p.speed + behind * 0.6, state.tune.speed * 0.6, state.tune.boost * 1.25);
    gx += p.fx * 90; gy += p.fy * 90; gz += p.fz * 90;
  }
  if (a.y < CFG.minAltitude + 30) gy += 80;
  const dx = gx - a.x, dy = gy - a.y, dz = gz - a.z, l = Math.hypot(dx, dy, dz) || 1;
  a.bank += (steerToward(a, dx / l, dy / l, dz / l, CFG.allyTurn, dt) * 1.1 - a.bank) * Math.min(1, dt * 4);
  a.speed += (want - a.speed) * Math.min(1, dt * 2);
  a.x += a.fx * a.speed * dt; a.y = clamp(a.y + a.fy * a.speed * dt, CFG.minAltitude, CFG.maxAltitude); a.z += a.fz * a.speed * dt;
  a.fireT -= dt;
  // Pip backs the player up but does not fight the battle alone: no shooting while the player has let go of the stick
  if (!e || state.phase !== "playing" || a.fireT > 0 || p.steadyT > CFG.steadyGrace) return;
  if (Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z) > CFG.allyRange || (a.fx * dx + a.fy * dy + a.fz * dz) / l < 0.97) return;
  const n = () => (rng() - 0.5) * 0.03; a.side = -a.side; a.burst++;
  a.fireT = a.burst % 8 === 0 ? 1.1 : 0.11;
  shoot(a.x + a.fx * 5, a.y + a.fy * 5, a.z + a.fz * 5, dx / l + n(), dy / l + n(), dz / l + n());
}
