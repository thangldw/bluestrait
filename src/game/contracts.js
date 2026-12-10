// Daily contracts: three small goals a day, the same for every player on that Tokyo day, filled in across any runs.
// Pure: no DOM, no storage. App.jsx loads/saves the record.
import { hash2 } from "./terrain.js";

// `stat` is a field of the finished run (progress.js newRun / foldEvents); `goal` is the total to reach that day.
export const CONTRACT_POOL = [
  { id: "kills-15", icon: "✦", text: "Shoot down 15 aircraft", stat: "kills", goal: 15 },
  { id: "kills-40", icon: "✸", text: "Shoot down 40 aircraft", stat: "kills", goal: 40 },
  { id: "aces-2", icon: "♠", text: "Down 2 enemy aces", stat: "aces", goal: 2 },
  { id: "bombers-6", icon: "✚", text: "Stop 6 bombers", stat: "bombers", goal: 6 },
  { id: "ships-2", icon: "⚓", text: "Sink 2 ships", stat: "ships", goal: 2 },
  { id: "pickups-4", icon: "◆", text: "Grab 4 pickups", stat: "pickups", goal: 4 },
  { id: "streak-4", icon: "➶", text: "Get a 4-kill streak", stat: "maxStreak", goal: 4, best: true },
  { id: "wins-2", icon: "★", text: "Win 2 missions", stat: "wins", goal: 2 },
  { id: "stars-3", icon: "✪", text: "Win a mission with 3 stars", stat: "threeStars", goal: 1 },
  { id: "flights-3", icon: "✈", text: "Fly 3 sorties", stat: "flights", goal: 3 },
  { id: "clean-2", icon: "◇", text: "Clear 2 waves without a hit", stat: "cleanWaves", goal: 2 },
];
export const CONTRACT_XP = 150, ALL_DONE_XP = 300;

// The day's three contracts, picked by a hash of the date so everyone gets the same ones.
export function contractsFor(day) {
  const n = Number(String(day).replace(/\D/g, "")) || 1, pool = CONTRACT_POOL.slice(), out = [];
  for (let k = 0; out.length < 3; k++) {
    const c = pool.splice(Math.floor(hash2(n, k + 11) * pool.length), 1)[0];
    if (!out.some((o) => o.stat === c.stat)) out.push(c);
  }
  return out;
}

const fresh = (day) => ({ day, progress: {}, done: [], bonus: false });
// A stored record cleaned up; a record from another day starts over.
export function cleanContracts(value, day) {
  if (!value || value.day !== day) return fresh(day);
  const ids = new Set(contractsFor(day).map((c) => c.id));
  const progress = {};
  for (const id of ids) { const v = Number(value.progress?.[id]); if (Number.isFinite(v) && v > 0) progress[id] = Math.floor(v); }
  return { day, progress, done: Array.isArray(value.done) ? value.done.filter((id) => ids.has(id)) : [], bonus: value.bonus === true };
}

// Add one finished run. Returns the new record, the contracts it completed and the XP they are worth.
export function applyRun(record, day, run) {
  const rec = cleanContracts(record, day), next = { ...rec, progress: { ...rec.progress }, done: rec.done.slice() }, completed = [];
  for (const c of contractsFor(day)) {
    if (next.done.includes(c.id)) continue;
    const got = Number(run[c.stat]) || 0;
    next.progress[c.id] = Math.min(c.goal, c.best ? Math.max(next.progress[c.id] || 0, got) : (next.progress[c.id] || 0) + got);
    if (next.progress[c.id] >= c.goal) { next.done.push(c.id); completed.push(c); }
  }
  let xp = completed.length * CONTRACT_XP, bonus = false;
  if (!next.bonus && next.done.length === 3) { next.bonus = bonus = true; xp += ALL_DONE_XP; }
  return { record: next, completed, bonus, xp };
}
