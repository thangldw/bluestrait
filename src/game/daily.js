// Daily Sortie: one Survival run a day with a modifier picked from the Tokyo calendar date, the same for every player.
export const MODIFIERS = [
  { id: "aces", name: "Aces High", blurb: "Every enemy fighter is an ace.", icon: "♠" },
  { id: "glass", name: "Glass Cannon", blurb: "Your guns hit twice as hard, and so do theirs.", icon: "✦" },
  { id: "rain", name: "Crystal Rain", blurb: "Every kill drops a pickup.", icon: "✚" },
  { id: "flak", name: "Flak Alley", blurb: "Two patrol ships join every wave.", icon: "⚓" },
  { id: "swarm", name: "Swarm", blurb: "Bigger waves of weaker fighters.", icon: "✸" },
];

/** Tokyo calendar date (YYYY-MM-DD). */
export function tokyoDay(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

/** Days since 1970-01-01 for a YYYY-MM-DD date. */
const dayNumber = (day) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

export function modifierFor(day) {
  const n = dayNumber(day);
  return MODIFIERS[((n % MODIFIERS.length) + MODIFIERS.length) % MODIFIERS.length];
}

/** Seed for the day's run so every player meets the same opening. */
export const seedFor = (day) => ((dayNumber(day) * 2654435761) >>> 0) || 1;

/**
 * Record a finished daily run. `record` is { day, best, streak, last } from storage (or null).
 * The streak counts consecutive days with at least one daily run; missing a day resets it to 1.
 */
export function recordDaily(record, day, score) {
  const r = record && typeof record === "object" ? record : {};
  const last = typeof r.last === "string" ? r.last : null;
  const streak = last === day ? (Number(r.streak) || 1) : last && dayNumber(day) - dayNumber(last) === 1 ? (Number(r.streak) || 0) + 1 : 1;
  const best = r.day === day ? Math.max(Number(r.best) || 0, score) : score;
  return { day, best, streak, last: day, newBest: r.day !== day || score > (Number(r.best) || 0) };
}

/** What the title shows: today's best only if it is today's record, and a streak only if it is still alive. */
export function dailyView(record, day) {
  const r = record && typeof record === "object" ? record : {};
  const alive = typeof r.last === "string" && dayNumber(day) - dayNumber(r.last) <= 1;
  return { best: r.day === day ? Number(r.best) || 0 : 0, streak: alive ? Number(r.streak) || 0 : 0, played: r.day === day };
}
