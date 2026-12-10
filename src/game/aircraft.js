// Plan views are the right half as [x, z] with the nose at negative z; one unit is roughly 1.5 m.
export const AIRCRAFT = [
  { id: 0, name: "F-35", role: "Balanced all-rounder", stats: { agility: 1, guns: 1, hull: 100 }, color: [0.33, 0.36, 0.39],
    body: [[0, -5], [0.35, -4.2], [0.75, -2.6], [1.25, -1.6], [1.25, 2.6], [0.8, 3.4], [0.55, 4.6], [0, 4.6]], wing: [[1.2, -1.5], [3.5, 0.9], [3.5, 1.7], [1.2, 2.2]],
    stab: [[0.9, 2.6], [2.45, 4.3], [2.45, 4.9], [1, 4.5]], fin: [[1.6, 0], [3.9, 0], [4.4, 1.7], [3.6, 1.7]], finX: 1, cant: 0.36, nozzles: [[0, 4.6, 0.5]], hump: [0.8, 0.6, 3.5] },
  { id: 1, name: "J-35", role: "Fastest guns, lighter hull", stats: { agility: 1.05, guns: 1.25, hull: 85 }, color: [0.25, 0.28, 0.31],
    body: [[0, -5.2], [0.3, -4.4], [0.7, -2.8], [1.15, -1.7], [1.15, 3], [0.95, 4.4], [0, 4.4]], wing: [[1.1, -1.3], [3.45, 1.2], [3.45, 1.9], [1.1, 2.4]],
    stab: [[0.95, 3], [2.5, 4.6], [2.5, 5.1], [1, 4.7]], fin: [[2.2, 0], [4.2, 0], [4.7, 1.6], [3.9, 1.6]], finX: 0.95, cant: 0.4, nozzles: [[-0.5, 4.5, 0.38], [0.5, 4.5, 0.38]], hump: [0.7, 0.52, 3.7] },
  { id: 2, name: "Su-57", role: "Quickest on the stick", stats: { agility: 1.28, guns: 1, hull: 95 }, color: [0.36, 0.43, 0.52],
    body: [[0, -5.75], [0.3, -4.9], [0.6, -3.2], [1, -2.6], [1.9, -1.6], [1.9, 3.2], [1.5, 4.2], [0.45, 4.2], [0.35, 5.75], [0, 5.75]], wing: [[1.85, -1.5], [4, 1.6], [4, 2.4], [2.6, 2.7], [1.85, 2.9]],
    stab: [[1.6, 3.1], [3, 4.6], [3, 5.2], [1.6, 4.6]], fin: [[2.4, 0], [3.9, 0], [4.3, 1.3], [3.5, 1.3]], finX: 1.55, cant: 0.46, nozzles: [[-1.15, 4.4, 0.5], [1.15, 4.4, 0.5]], hump: [0.75, 0.55, 4] },
  { id: 3, name: "KF-21", role: "Heaviest armour", stats: { agility: 0.95, guns: 0.95, hull: 130 }, color: [0.2, 0.22, 0.25],
    body: [[0, -5.2], [0.32, -4.3], [0.7, -2.7], [1.3, -1.7], [1.3, 3.3], [1, 4.3], [0, 4.3]], wing: [[1.25, -1.6], [3.45, 1.3], [3.45, 1.9], [2.2, 2.5], [1.25, 2.2]],
    stab: [[1, 2.9], [2.6, 4.2], [2.6, 4.8], [1.9, 5], [1, 4.5]], fin: [[1.8, 0], [4, 0], [4.3, 1.7], [3.3, 1.7]], finX: 1.05, cant: 0.42, nozzles: [[-0.55, 4.4, 0.42], [0.55, 4.4, 0.42]], hump: [0.82, 0.58, 3.6] },
  // --- 1940s piston aircraft (era "ww2"): straight wings, a propeller instead of jet nozzles. `bombs` > 0 means it can dive-bomb ships.
  { id: 4, name: "F4F Wildcat", era: "ww2", role: "Rugged carrier fighter", stats: { agility: 0.95, guns: 1, hull: 120 }, bombs: 0, color: [0.27, 0.33, 0.42],
    body: [[0, -4.2], [0.75, -3.9], [0.95, -2.4], [0.9, 1.4], [0.42, 3.7], [0, 4.1]], wing: [[0.9, -1.5], [4.3, -1.05], [4.3, 0.1], [0.9, 0.85]],
    stab: [[0.4, 2.9], [1.9, 3.2], [1.9, 3.95], [0.4, 4]], fin: [[1.9, 0], [3.9, 0], [3.7, 1.7], [2.8, 1.7]], finX: 0, cant: 0, nozzles: [], props: [[0, -4.25, 1.35]], hump: [0.62, 0.55, 1.6] },
  { id: 5, name: "SBD Dauntless", era: "ww2", role: "Dive bomber: drops bombs on ships", stats: { agility: 0.85, guns: 0.7, hull: 110 }, bombs: 2, color: [0.3, 0.35, 0.42],
    body: [[0, -4.8], [0.65, -4.5], [0.8, -2.8], [0.75, 2.2], [0.35, 4.4], [0, 4.7]], wing: [[0.75, -1.3], [5.1, -0.5], [5.1, 0.45], [0.75, 1.3]],
    stab: [[0.35, 3.4], [2.1, 3.7], [2.1, 4.5], [0.35, 4.6]], fin: [[2.2, 0], [4.6, 0], [4.4, 1.8], [3.3, 1.8]], finX: 0, cant: 0, nozzles: [], props: [[0, -4.85, 1.3]], hump: [0.55, 0.55, 2.4] },
  { id: 6, name: "A6M Zero", era: "ww2", role: "Agile carrier fighter", stats: { agility: 1.1, guns: 1, hull: 30 }, bombs: 0, color: [0.66, 0.66, 0.6],
    body: [[0, -4.4], [0.6, -4.1], [0.78, -2.6], [0.7, 1.6], [0.3, 4.1], [0, 4.4]], wing: [[0.75, -1.5], [4.4, -0.75], [4.8, -0.25], [4.4, 0.35], [0.75, 0.95]],
    stab: [[0.3, 3.2], [1.8, 3.5], [1.8, 4.2], [0.3, 4.3]], fin: [[2.1, 0], [4.2, 0], [4, 1.6], [3.1, 1.6]], finX: 0, cant: 0, nozzles: [], props: [[0, -4.45, 1.3]], hump: [0.5, 0.5, 1.8] },
  { id: 7, name: "D3A Val", era: "ww2", role: "Dive bomber", stats: { agility: 0.7, guns: 0.5, hull: 40 }, bombs: 0, color: [0.4, 0.45, 0.32],
    body: [[0, -4.7], [0.65, -4.4], [0.8, -2.7], [0.7, 2], [0.3, 4.4], [0, 4.7]], wing: [[0.75, -1.3], [4.2, -0.7], [4.9, -0.2], [4.3, 0.4], [0.75, 1.2]],
    stab: [[0.3, 3.5], [2, 3.8], [2, 4.5], [0.3, 4.6]], fin: [[2.2, 0], [4.4, 0], [4.2, 1.7], [3.2, 1.7]], finX: 0, cant: 0, nozzles: [], props: [[0, -4.75, 1.3]], hump: [0.5, 0.5, 2.6] },
  { id: 8, name: "Spitfire", era: "ww2", role: "Quickest on the stick", stats: { agility: 1.12, guns: 1.05, hull: 95 }, bombs: 0, color: [0.36, 0.38, 0.24],
    body: [[0, -4.9], [0.55, -4.6], [0.72, -2.8], [0.62, 2], [0.26, 4.4], [0, 4.7]], wing: [[0.6, -1.7], [2.4, -1.65], [4.1, -1.05], [4.8, -0.1], [4.2, 0.55], [0.6, 0.9]],
    stab: [[0.26, 3.5], [1.4, 3.55], [1.9, 4], [1.4, 4.4], [0.26, 4.5]], fin: [[2.3, 0], [4.6, 0], [4.3, 1.6], [3.3, 1.7]], finX: 0, cant: 0, nozzles: [], props: [[0, -4.95, 1.25]], hump: [0.45, 0.48, 1.6] },
  { id: 9, name: "Hurricane", era: "ww2", role: "Steady gun platform, heavier hull", stats: { agility: 0.98, guns: 1.1, hull: 115 }, bombs: 0, color: [0.33, 0.33, 0.22],
    body: [[0, -4.7], [0.65, -4.4], [0.9, -2.6], [0.85, 2], [0.35, 4.4], [0, 4.7]], wing: [[0.85, -1.7], [4.8, -1], [4.9, 0.05], [0.85, 0.95]],
    stab: [[0.35, 3.4], [2, 3.6], [2, 4.4], [0.35, 4.5]], fin: [[2.2, 0], [4.6, 0], [4.4, 1.8], [3.2, 1.8]], finX: 0, cant: 0, nozzles: [], props: [[0, -4.75, 1.3]], hump: [0.55, 0.55, 2] },
  { id: 10, name: "Bf 109", era: "ww2", role: "Fast escort fighter", stats: { agility: 1.05, guns: 1, hull: 34 }, bombs: 0, color: [0.42, 0.45, 0.43],
    body: [[0, -4.6], [0.55, -4.3], [0.72, -2.6], [0.62, 1.8], [0.26, 4.2], [0, 4.5]], wing: [[0.65, -1.4], [4.1, -0.85], [4.25, -0.2], [4.05, 0.3], [0.65, 0.75]],
    stab: [[0.26, 3.3], [1.7, 3.5], [1.7, 4.1], [0.26, 4.2]], fin: [[2.1, 0], [4.3, 0], [4.1, 1.5], [3.2, 1.5]], finX: 0, cant: 0, nozzles: [], props: [[0, -4.65, 1.25]], hump: [0.45, 0.48, 1.5] },
  { id: 11, name: "Ju 87 Stuka", era: "ww2", role: "Dive bomber", stats: { agility: 0.65, guns: 0.5, hull: 42 }, bombs: 0, color: [0.36, 0.4, 0.34],
    body: [[0, -4.8], [0.7, -4.5], [0.85, -2.7], [0.75, 2.2], [0.3, 4.5], [0, 4.8]], wing: [[0.8, -1.3], [2.3, -1.1], [4.9, -0.6], [5, 0.3], [2.3, 0.7], [0.8, 1.1]],
    stab: [[0.3, 3.6], [2, 3.8], [2, 4.6], [0.3, 4.7]], fin: [[2.3, 0], [4.6, 0], [4.4, 1.7], [3.3, 1.7]], finX: 0, cant: 0, nozzles: [], props: [[0, -4.85, 1.3]], hump: [0.55, 0.55, 2.8] },
  { id: 12, name: "Do 17", era: "ww2", role: "Twin-engine bomber", stats: { agility: 0.55, guns: 0.5, hull: 70 }, bombs: 0, color: [0.38, 0.42, 0.38],
    body: [[0, -5.2], [0.6, -4.9], [0.7, -3], [0.55, 3.2], [0.3, 4.8], [0, 5]], wing: [[0.65, -1.3], [5.6, -0.6], [5.7, 0.3], [0.65, 1.1]],
    stab: [[0.3, 4], [2.1, 4.1], [2.1, 4.8], [0.3, 4.9]], fin: [[2.4, 0], [4.6, 0], [4.4, 1.4], [3.4, 1.4]], finX: 1.9, cant: 0, nozzles: [], props: [[-2.2, -2, 1.1], [2.2, -2, 1.1]], hump: [0.6, 0.55, 2.4] },
  { id: 13, name: "He 111", era: "ww2", role: "Heavy bomber", stats: { agility: 0.5, guns: 0.5, hull: 90 }, bombs: 0, color: [0.4, 0.43, 0.37],
    body: [[0, -5.4], [0.75, -5], [0.9, -3], [0.75, 3.2], [0.35, 5], [0, 5.2]], wing: [[0.85, -1.6], [6.4, -0.7], [6.5, 0.4], [0.85, 1.3]],
    stab: [[0.35, 4], [2.3, 4.2], [2.3, 5], [0.35, 5.1]], fin: [[2.4, 0], [4.8, 0], [4.6, 1.8], [3.4, 1.8]], finX: 0, cant: 0, nozzles: [], props: [[-2.4, -2.2, 1.2], [2.4, -2.2, 1.2]], hump: [0.7, 0.6, 2.6] },
];

// Bombers fly to a target instead of dogfighting (model.js). Ids by role, for campaign rosters.
export const BOMBER_IDS = new Set([7, 11, 12, 13]);

export const mirrorOutline = (half) => half.map(([x, z]) => [-x, z]);
// A half outline that starts and ends on the centre line, closed into the whole shape.
export const fullOutline = (half) => half.concat(half.slice().reverse().filter(([x]) => x !== 0).map(([x, z]) => [-x, z]));

const ring = (points) => `M${points.map(([x, z]) => `${x} ${z}`).join("L")}Z`;
export function silhouettePath(aircraft) {
  return ring(fullOutline(aircraft.body)) + [aircraft.wing, aircraft.stab].map((half) => ring(half) + ring(mirrorOutline(half))).join("");
}
