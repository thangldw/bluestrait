// Paint schemes for the player's aircraft. `rank` is the pilot rank index (progress.js RANKS) that unlocks it.
// `hull` null keeps the aircraft's own grey; `trim` tints the wings and tail.
export const LIVERIES = [
  { id: "factory", name: "Factory grey", rank: 0, hull: null, trim: null, swatch: ["#5b6470", "#3f4650"] },
  { id: "sakura", name: "Sakura", rank: 1, hull: [0.95, 0.62, 0.72], trim: [0.98, 0.9, 0.93], swatch: ["#f39fb8", "#fbe6ee"] },
  { id: "mint", name: "Mint soda", rank: 2, hull: [0.45, 0.85, 0.74], trim: [0.92, 0.98, 0.95], swatch: ["#73d9bc", "#ebfaf3"] },
  { id: "sunny", name: "Sunny side", rank: 3, hull: [1, 0.8, 0.3], trim: [0.98, 0.5, 0.25], swatch: ["#ffcc4d", "#fa8040"] },
  { id: "lagoon", name: "Lagoon", rank: 4, hull: [0.2, 0.55, 0.95], trim: [0.85, 0.95, 1], swatch: ["#338cf2", "#d9f2ff"] },
  { id: "midnight", name: "Midnight", rank: 5, hull: [0.12, 0.1, 0.22], trim: [0.55, 0.4, 1], swatch: ["#1f1a38", "#8c66ff"] },
  { id: "aurora", name: "Aurora", rank: 6, hull: [0.55, 0.95, 0.9], trim: [0.75, 0.45, 1], swatch: ["#8cf2e6", "#bf73ff"] },
];

export const liveryById = (id) => LIVERIES.find((l) => l.id === id) || LIVERIES[0];
export const liveryUnlocked = (livery, rankIndex) => rankIndex >= livery.rank;
