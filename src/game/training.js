// Flight School: a run with no waves that teaches one control at a time. Pure; the HUD shows the step's text (LESSONS).
import { CFG } from "./config.js";
import { launchThreat } from "./combat.js";

export const LESSONS = ["steer", "boost", "roll", "guns", "missile", "flares", "focus"];
export const newTraining = () => ({ step: 0, progress: 0, wait: 1.2, armed: false });

function spawnDrone(state, dist, hp, missileOnly) {
  const p = state.player, e = state.enemies[0], a = p.yaw + 0.25;
  Object.assign(e, { alive: true, type: 3, ace: false, boss: false, ground: false, carrier: false, decor: false, bomber: false, name: "DRONE", drone: true, missileOnly, hp, max: hp, speed: 46, turn: 0.4, bank: 0,
    x: p.x + Math.sin(a) * dist, y: Math.min(CFG.maxAltitude - 60, Math.max(CFG.minAltitude + 70, p.y + 15)), z: p.z - Math.cos(a) * dist, fx: Math.sin(a), fy: 0, fz: -Math.cos(a), mode: "flank", modeT: 1e9 });
}

// Returns true once every lesson is done. `turned` is how far the nose moved this step, in radians.
export function stepTraining(state, input, turned, dt, events) {
  const tr = state.training, p = state.player, id = LESSONS[tr.step], has = (type) => events.some((e) => e.type === type);
  p.hull = Math.max(p.hull, state.tune.hull * 0.4);   // nobody gets shot down in school
  if (tr.wait > 0) { tr.wait -= dt; return false; }
  const drone = state.enemies[0], away = drone.alive ? Math.hypot(drone.x - p.x, drone.z - p.z) : Infinity;
  if (id === "steer") tr.progress += turned / 2.4;
  else if (id === "boost") tr.progress += input.boost ? dt / 1.6 : 0;
  else if (id === "roll") tr.progress = has("roll") ? 1 : 0;
  else if (id === "guns" || id === "missile") {
    if (events.some((e) => e.type === "kill" && (id === "guns" || e.byMissile))) tr.progress = 1;
    else if (away > 900) spawnDrone(state, id === "guns" ? 260 : 480, id === "guns" ? 40 : 60, id === "missile");
    if (id === "missile" && p.missiles < 1) p.missiles = 1;
  } else if (id === "flares") {
    if (has("decoy")) tr.progress = 1;
    else if (!state.threats.some((m) => m.alive)) { p.flares = Math.max(p.flares, 1); launchThreat(state, { x: p.x - p.fx * 620, y: p.y + 20, z: p.z - p.fz * 620 }, events); }
  } else if (id === "focus") {
    if (!tr.armed) { p.focus = 1; tr.armed = true; }
    if (p.focusT > 0) tr.progress += dt / (CFG.focusTime * 0.85);   // long enough to feel the world slow down
  }
  if (tr.progress < 1) return false;
  events.push({ type: "lesson", id }); state.score += 100;
  Object.assign(tr, { step: tr.step + 1, progress: 0, wait: 1.4, armed: false });
  if (LESSONS[tr.step] !== "missile") drone.alive = false;
  return tr.step >= LESSONS.length;
}
