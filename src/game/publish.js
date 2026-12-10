import { hostileCount } from "./model.js";
import { MISSIONS } from "./missions.js";

export const PUBLISH_INTERVAL_MS = 66;

// The few numbers React needs for the HUD and menus; the simulation itself never goes through React.
export function snapshot(state) {
  return { phase: state.phase, score: Math.round(state.score), wave: state.wave, waveSize: state.waveSize, hostile: hostileCount(state), kills: state.kills,
    hull: Math.round(state.player.hull), hullMax: state.tune.hull, missiles: state.player.missiles, aircraftId: state.aircraftId,
    mission: state.mission, missionWaves: MISSIONS[state.mission]?.waves.length ?? 0, ships: state.enemies.reduce((n, e) => n + (e.alive && e.ground ? 1 : 0), 0),
    boss: bossHp(state), overdrive: Math.ceil(state.player.overT), stars: state.stars, mod: state.mod || null,
    campaign: state.campaign, era: state.tune.era, bombs: state.tune.bombs, armsMax: state.tune.missiles, reason: state.reason, goal: goalOf(state) };
}

// Mission objective for the HUD: time held for timer goals, bombers through for target goals.
function goalOf(state) {
  const g = MISSIONS[state.mission]?.goal;
  if (!g) return null;
  if (g.type === "timer") return { type: "timer", label: g.label, done: Math.floor(state.goalT), of: g.seconds };
  return { type: "target", label: g.target.name, done: state.leaked, of: g.allowed + 1 };
}

const bossHp = (state) => { const b = state.enemies.find((e) => e.alive && e.boss); return b ? Math.max(0, Math.round((b.hp / b.max) * 100)) : -1; };

// The render loop runs every frame, but React only needs HUD-rate updates. Changes a player would notice at once publish immediately.
export function shouldPublish(published, next, events, now, lastAt) {
  if (!published) return true;
  if (published.phase !== next.phase || published.wave !== next.wave || published.kills !== next.kills || published.missiles !== next.missiles || published.hostile !== next.hostile || published.boss !== next.boss || published.overdrive !== next.overdrive || published.goal?.done !== next.goal?.done) return true;
  if (events.some((e) => e.type === "hurt")) return true;
  return now - lastAt >= PUBLISH_INTERVAL_MS;
}
