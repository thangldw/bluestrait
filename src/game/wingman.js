// "Pip", the wingman on the radio: short, friendly lines picked from simulation events.
// Pure: returns a line (or "") for a batch of events; the caller rate-limits and shows it.
const LINES = {
  start: ["Pip here! I've got your six.", "Wheels up! Let's keep the strait blue.", "Ready when you are, flight lead!"],
  wave: ["Bandits on the scope!", "Here they come, stay sharp!", "Heads up, new contacts!"],
  ships: ["Ships below! Mind the flak.", "Patrol boats spotted. Watch those guns!"],
  boss: ["That's the flagship! Big one, big one!", "Flagship inbound. You can do this!"],
  ace: ["Splashed an ace! Show-off.", "Ace down! I'm telling everyone."],
  streak: ["You're on fire!", "Wow, save some for me!", "Unstoppable!"],
  low: ["Hull's hurting! Grab a repair crystal!", "Easy there, you're smoking!", "Break off and heal up!"],
  pickup: ["Nice pick-up!", "Ooh, shiny!", "Sweet, that'll help."],
  clear: ["Sky's clear. Breathe.", "Good work! Next wave's coming.", "All quiet... for now."],
  won: ["Mission complete! Snacks on me.", "We did it! The strait is safe.", "Textbook flying, lead!"],
  over: ["Lead's down! We'll get them next time.", "Punch out! I'll cover you.", "Shake it off, we go again."],
};

export const WINGMAN_KEYS = Object.keys(LINES);

// `pick(n)` returns an index below n (seeded in tests). `hullFrac` is the player's hull share after the events.
export function wingmanLine(events, { hullFrac = 1, streak = 0, wasLow = false } = {}, pick = (n) => Math.floor(Math.random() * n)) {
  const say = (key) => LINES[key][pick(LINES[key].length)];
  for (const e of events) {
    if (e.type === "won") return say("won");
    if (e.type === "over") return say("over");
  }
  for (const e of events) {
    if (e.type === "wave") return say(e.boss ? "boss" : e.ships ? "ships" : e.wave === 1 ? "start" : "wave");
    if (e.type === "kill" && e.ace) return say("ace");
    if (e.type === "clear") return say("clear");
    if (e.type === "pickup") return say("pickup");
  }
  if (events.some((e) => e.type === "hurt") && hullFrac < 0.35 && !wasLow) return say("low");
  if (events.some((e) => e.type === "kill") && (streak === 3 || streak === 6)) return say("streak");
  return "";
}
