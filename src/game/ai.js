import { CFG } from "./config.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Turn the unit vector (fx, fy, fz) on `o` toward the unit direction d by at most rate*dt. Returns the lateral turn in [-1, 1] for banking.
export function steerToward(o, dx, dy, dz, rate, dt) {
  const dot = clamp(o.fx * dx + o.fy * dy + o.fz * dz, -1, 1), angle = Math.acos(dot), side = o.fx * dz - o.fz * dx;
  if (angle > 1e-4) {
    const k = Math.min(1, rate * dt / angle);
    let x = o.fx + (dx - o.fx) * k, y = o.fy + (dy - o.fy) * k, z = o.fz + (dz - o.fz) * k;
    // straight behind: a plain blend passes through zero, so nudge sideways first
    if (dot < -0.999) { x += -o.fz * 0.05; z += o.fx * 0.05; }
    const l = Math.hypot(x, y, z) || 1; o.fx = x / l; o.fy = y / l; o.fz = z / l;
  }
  return clamp(side * 3, -1, 1);
}

// Pick the enemy's mode and the direction it wants to fly. One attacker at a time; the rest flank.
export function updateEnemy(state, e, dt, rng) {
  const p = state.player, playing = state.phase === "playing";
  const tx = p.x - e.x, ty = p.y - e.y, tz = p.z - e.z, dist = Math.hypot(tx, ty, tz) || 1;
  e.modeT -= dt;
  const tailed = playing && dist < 400 && (p.fx * -tx + p.fy * -ty + p.fz * -tz) / dist > 0.95;
  if (e.mode === "attack" && dist < CFG.breakDistance) {
    e.mode = "break"; e.modeT = 1.5 + rng();
    const s = rng() < 0.5 ? 1 : -1; let bx = -e.fz * s, by = rng() - 0.3, bz = e.fx * s; const l = Math.hypot(bx, by, bz) || 1;
    e.bx = bx / l; e.by = by / l; e.bz = bz / l; state.attackers--;
  } else if (tailed && e.mode !== "evade" && rng() < dt * (e.ace ? 2.2 : 1.1)) {
    if (e.mode === "attack") state.attackers--;
    e.mode = "evade"; e.modeT = 1.2 + rng() * 1.2;
  } else if (e.modeT <= 0) {
    if (playing && e.mode !== "attack" && state.attackers < state.rules.attackers) { e.mode = "attack"; e.modeT = 6 + rng() * 4; state.attackers++; }
    else {
      if (e.mode === "attack") state.attackers--;
      e.mode = "flank"; e.modeT = 3 + rng() * 3; const a = rng() * 6.283;
      e.wx = p.x + Math.cos(a) * 340; e.wy = clamp(p.y + (rng() - 0.5) * 200, CFG.minAltitude + 50, CFG.maxAltitude - 50); e.wz = p.z + Math.sin(a) * 340;
      // aces do not circle: they work their way round behind the player and attack from there
      if (e.ace) { e.wx = p.x - p.fx * 260 - p.fz * 120 * (a > 3.14 ? 1 : -1); e.wy = clamp(p.y + 60, CFG.minAltitude + 50, CFG.maxAltitude - 50); e.wz = p.z - p.fz * 260 + p.fx * 120 * (a > 3.14 ? 1 : -1); e.modeT *= 0.7; }
    }
  }
  const lead = dist / CFG.enemyBulletSpeed;
  e.lx = p.x + p.fx * p.speed * lead; e.ly = p.y + p.fy * p.speed * lead; e.lz = p.z + p.fz * p.speed * lead;
  let dx, dy, dz;
  if (e.mode === "attack") { dx = e.lx - e.x; dy = e.ly - e.y; dz = e.lz - e.z; }
  else if (e.mode === "flank") { dx = e.wx - e.x; dy = e.wy - e.y; dz = e.wz - e.z; }
  else if (e.mode === "break") { dx = e.bx; dy = e.by; dz = e.bz; }
  else { const rl = Math.hypot(e.fz, e.fx) || 1, w = Math.sin(state.t * 4 + e.phase) * 1.3; dx = e.fx + (-e.fz / rl) * w; dy = e.fy + Math.cos(state.t * 3 + e.phase) * 0.8; dz = e.fz + (e.fx / rl) * w; }
  let l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  if (e.y < CFG.minAltitude + 45) dy += 0.9;
  if (e.y > CFG.maxAltitude - 35) dy -= 0.9;
  const r = Math.hypot(e.x, e.z); if (r > CFG.arenaRadius + 100) { dx -= e.x / r * 1.5; dz -= e.z / r * 1.5; }
  l = Math.hypot(dx, dy, dz) || 1; e.dx = dx / l; e.dy = dy / l; e.dz = dz / l;
  return dist;
}
