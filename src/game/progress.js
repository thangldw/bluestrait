// Pilot progression: per-run stats folded from simulation events, medals, and an XP rank that persists across runs.
// Pure: no DOM, no storage. App.jsx loads/saves the profile.

export const RANKS = [
  { name: "Cadet", xp: 0 },
  { name: "Wingman", xp: 500 },
  { name: "Lieutenant", xp: 1500 },
  { name: "Captain", xp: 4000 },
  { name: "Major", xp: 9000 },
  { name: "Ace", xp: 18000 },
  { name: "Legend", xp: 35000 },
];

// `test(run, profile)` sees the finished (or ongoing) run's stats and the stored profile.
export const MEDALS = [
  { id: "first-blood", name: "First Blood", hint: "Shoot down your first aircraft", icon: "✦", test: (r) => r.kills >= 1 },
  { id: "ace-down", name: "Ace Hunter", hint: "Shoot down an enemy ace", icon: "♠", test: (r) => r.aces >= 1 },
  { id: "sinker", name: "Deep Six", hint: "Sink a patrol ship", icon: "⚓", test: (r) => r.ships >= 1 },
  { id: "flagship", name: "Crown Breaker", hint: "Bring down the flagship", icon: "♛", test: (r) => r.boss >= 1 },
  { id: "streak-5", name: "Rampage", hint: "Five kills in one streak", icon: "✸", test: (r) => r.maxStreak >= 5 },
  { id: "clean-wave", name: "Untouched", hint: "Clear a wave without taking a hit", icon: "◇", test: (r) => r.cleanWaves >= 1 },
  { id: "missileer", name: "Fox Three", hint: "Three missile kills in one run", icon: "➶", test: (r) => r.missileKills >= 3 },
  { id: "collector", name: "Scavenger", hint: "Take five pickups in one run", icon: "✚", test: (r) => r.pickups >= 5 },
  { id: "survivor", name: "Iron Wall", hint: "Reach wave 10 in Survival", icon: "▲", test: (r) => r.mission < 0 && r.wave >= 10 },
  { id: "three-stars", name: "Flawless", hint: "Win a mission with three stars", icon: "★", test: (r) => r.stars === 3 },
  { id: "dodger", name: "Matador", hint: "Shake off three missiles with a late roll in one run", icon: "↻", test: (r) => r.dodges >= 3 },
  { id: "decoyer", name: "Fireworks", hint: "Fool five missiles with flares in one run", icon: "✺", test: (r) => r.decoys >= 5 },
];

// `types`: aircraft types shot down (for the logbook); `bombers`, `wins`, `threeStars`, `flights` feed the daily contracts.
export const newRun = (mission = -1) => ({ mission, types: [], bombers: 0, wins: 0, threeStars: 0, flights: 1, kills: 0, aces: 0, ships: 0, boss: 0, streak: 0, maxStreak: 0, missileKills: 0, pickups: 0, wave: 0, hitThisWave: false, cleanWaves: 0, stars: 0, dodges: 0, decoys: 0 });

// Fold one batch of simulation events into the run. Returns the callout to show for a kill streak, if any.
export function foldEvents(run, events) {
  let callout = "";
  for (const e of events) {
    if (e.type === "kill" && e.byAlly) continue;   // Pip keeps their own tally
    if (e.type === "kill") {
      run.kills++; run.streak++; run.maxStreak = Math.max(run.maxStreak, run.streak);
      if (Number.isInteger(e.aircraft) && !run.types.includes(e.aircraft)) run.types.push(e.aircraft);
      if (e.bomber) run.bombers++;
      if (e.ace) run.aces++; if (e.ground) run.ships++; if (e.boss) run.boss++; if (e.byMissile) run.missileKills++;
      callout = STREAK_CALLOUTS[run.streak] || callout;
    } else if (e.type === "hurt") { run.streak = 0; run.hitThisWave = true; }
    else if (e.type === "pickup") run.pickups++;
    else if (e.type === "dodge") run.dodges++;
    else if (e.type === "decoy") run.decoys++;
    else if (e.type === "wave") { run.wave = e.wave; run.hitThisWave = false; }
    else if (e.type === "clear" || e.type === "won") { if (!run.hitThisWave && run.wave > 0) run.cleanWaves++; if (e.type === "won") { run.stars = e.stars || 0; run.wins = 1; run.threeStars = run.stars === 3 ? 1 : 0; } }
  }
  return callout;
}

const STREAK_CALLOUTS = { 2: "DOUBLE KILL", 3: "TRIPLE KILL", 5: "RAMPAGE", 8: "UNSTOPPABLE", 12: "LEGENDARY" };

// Medals this run earns that the profile does not have yet.
export const earnedMedals = (run, owned) => MEDALS.filter((m) => !owned.includes(m.id) && m.test(run)).map((m) => m.id);

export const xpForScore = (score) => Math.max(0, Math.round(score / 10));

export function rankFor(xp) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  const next = RANKS[i + 1];
  return { index: i, name: RANKS[i].name, xp, floor: RANKS[i].xp, next: next ? next.xp : null, progress: next ? (xp - RANKS[i].xp) / (next.xp - RANKS[i].xp) : 1 };
}

// Sanitise a stored profile: unknown medals dropped, xp a finite non-negative integer.
export function cleanProfile(value) {
  const ids = new Set(MEDALS.map((m) => m.id));
  const xp = Number(value?.xp);
  return { xp: Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0, medals: Array.isArray(value?.medals) ? [...new Set(value.medals.filter((id) => ids.has(id)))] : [] };
}
