// Pure terrain: shared by the renderer (mesh, sea depth) and the simulation (where ships may sail).
// Three theatres: the invented "strait", the "pacific" around Midway atoll, and the English "channel" with the
// Kent coast, the Thames and London. setTheatre() switches every caller at once.
export const hash2 = (ix, iy) => { let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function valueNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y) { let a = 0.5, s = 0; for (let i = 0; i < 4; i++) { s += a * valueNoise(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 7.1; a *= 0.5; } return s; }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const TERRAIN_PEAK = 58;
export const THEATRES = ["strait", "pacific", "channel"];

// Places the renderer dresses and the missions aim at (missions.js keeps its own copies of the numbers).
export const MIDWAY_CENTRE = { x: 0, z: 150 };
export const LONDON = { x: -700, z: 1000 };
// Thames centre line: flows east past London and widens toward the estuary.
export const thamesZ = (x) => LONDON.z + 60 * Math.sin((x - LONDON.x) / 420);
const thamesHalfWidth = (x) => 9 + Math.max(0, x - LONDON.x) * 0.03;
// Kent and Sussex coast: England lies at larger z, the Channel below it, France far beyond.
export const coastZ = (x) => -450 + 140 * (fbm(x * 0.0016 + 3, 1.7) - 0.5);

let current = "strait";
export const theatre = () => current;
export function setTheatre(id) { current = THEATRES.includes(id) ? id : "strait"; return current; }

function straitHeight(x, z) {
  const px = x / 7, pz = z / 7, h = fbm(px * 0.011, pz * 0.011) + 0.45 * fbm(px * 0.037 + 9, pz * 0.037 + 9) - 0.84;
  return h > 0 ? Math.min(TERRAIN_PEAK, Math.pow(h / 0.42, 1.25) * TERRAIN_PEAK) : h * 120;
}

// Midway: a ring reef about 10 km across in reality, scaled down; Sand Island to the west, Eastern Island to the east.
function pacificHeight(x, z) {
  const dx = x - MIDWAY_CENTRE.x, dz = z - MIDWAY_CENTRE.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
  const R = 235 + 18 * (fbm(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5) - 0.5) * 2;
  let h = r < R ? -7 : Math.max(-70, -7 - (r - R) * 0.3);
  h = Math.max(h, -60 + 61 * Math.exp(-(((r - R) / 9) ** 2)) * (0.97 + 0.06 * valueNoise(a * 18, 1)));   // the reef crest, just awash
  const island = (cx, cz, rx, rz, rot, peak) => {
    const ux = x - cx, uz = z - cz, c = Math.cos(rot), s = Math.sin(rot), e = ((ux * c + uz * s) / rx) ** 2 + ((-ux * s + uz * c) / rz) ** 2;
    return e < 1.3 ? peak * (1 - e) + 1.5 * (fbm(x * 0.05, z * 0.05) - 0.5) : -99;
  };
  return Math.max(h, island(-80, 255, 95, 55, 0.35, 6), island(105, 225, 60, 34, -0.2, 4.5));
}

function channelHeight(x, z) {
  const d = z - coastZ(x);   // > 0 inland England
  let h;
  if (d > 0) {
    const hills = 34 * Math.pow(fbm(x * 0.0021 + 11, z * 0.0021 + 4), 2) + 4 * fbm(x * 0.02, z * 0.02);
    h = 26 * smooth(0, 22, d) * (0.7 + 0.6 * valueNoise(x * 0.01, 3)) * (1 - smooth(120, 420, d)) + (6 + hills) * smooth(20, 380, d) + 1.5;
    const rd = Math.abs(z - thamesZ(x)), w = thamesHalfWidth(x);
    h = h * smooth(w, w + 40, rd) + -4 * (1 - smooth(w, w + 6, rd));
  } else if (z < -2500) {
    const f = -2500 - z; h = -6 + Math.min(1, f / 30) * 20 + 20 * fbm(x * 0.002, z * 0.002);
  } else {
    h = Math.max(-42, -3 + d * 0.12) + 2 * (fbm(x * 0.01, z * 0.01) - 0.5);
  }
  return Math.min(TERRAIN_PEAK, h);
}

// Height above sea level in world units; negative values are depth below the surface.
export function terrainHeight(x, z) {
  return current === "pacific" ? pacificHeight(x, z) : current === "channel" ? channelHeight(x, z) : straitHeight(x, z);
}
