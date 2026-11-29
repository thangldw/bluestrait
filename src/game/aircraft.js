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
];

export const mirrorOutline = (half) => half.map(([x, z]) => [-x, z]);
// A half outline that starts and ends on the centre line, closed into the whole shape.
export const fullOutline = (half) => half.concat(half.slice().reverse().filter(([x]) => x !== 0).map(([x, z]) => [-x, z]));

const ring = (points) => `M${points.map(([x, z]) => `${x} ${z}`).join("L")}Z`;
export function silhouettePath(aircraft) {
  return ring(fullOutline(aircraft.body)) + [aircraft.wing, aircraft.stab].map((half) => ring(half) + ring(mirrorOutline(half))).join("");
}
