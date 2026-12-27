// Challenge links: "#vs=<mission id or survival>.<score>.<difficulty>" on the game's address. No server; the link is the whole message.
import { MISSIONS } from "./missions.js";
import { DIFFICULTIES } from "./combat.js";

export function challengeHash({ mission, score, difficulty }) {
  return `#vs=${MISSIONS[mission]?.id ?? "survival"}.${Math.max(0, Math.round(score))}.${difficulty}`;
}

// Anything that is not exactly a known mission, a sane score and a known difficulty is ignored.
export function parseChallenge(hash) {
  const m = /^#vs=([a-z0-9-]+)\.(\d{1,7})\.([a-z]+)$/.exec(hash || ""); if (!m) return null;
  const mission = m[1] === "survival" ? -1 : MISSIONS.findIndex((q) => q.id === m[1]);
  if ((mission < 0 && m[1] !== "survival") || !Object.hasOwn(DIFFICULTIES, m[3]) || Number(m[2]) < 1) return null;
  return { mission, score: Number(m[2]), difficulty: m[3] };
}
