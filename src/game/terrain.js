// Pure terrain: shared by the renderer (mesh, sea depth) and the simulation (where ships may sail).
// Theatres (see THEATRES): the invented "strait", the "pacific" around Midway atoll, and the English "channel" with the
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
export const THEATRES = ["strait", "pacific", "channel", "oahu", "seto", "lowlands", "yalu", "delta", "arctic", "megacity"];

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

// Oahu: a central plain between two mountain ranges, Pearl Harbor's lagoon with Ford Island in the south, Haleiwa on the north shore.
export const PEARL = { x: 0, z: 650 };
function oahuHeight(x, z) {
  const e = Math.hypot(x / 1900, (z - 100) / 1350), coast = 1 - e + 0.06 * (fbm(x * 0.003, z * 0.003) - 0.5);
  if (coast < 0) return Math.max(-60, coast * 400);
  let h = 3 + coast * 30 + 4 * fbm(x * 0.01, z * 0.01);
  const ridge = (cx, w, hgt) => hgt * Math.exp(-(((x - cx) / w) ** 2)) * (0.6 + 0.8 * fbm(x * 0.02 + 3, z * 0.012));
  h += ridge(1000, 260, 60) + ridge(-1150, 300, 55);
  const lx = (x - PEARL.x) / 330, lz = (z - PEARL.z) / 190, lagoon = Math.hypot(lx, lz) + 0.15 * (fbm(x * 0.012, z * 0.012) - 0.5);
  if (lagoon < 1) h = Math.min(h, -9 * (1 - lagoon) - 1);
  if (Math.hypot((x - PEARL.x + 10) / 70, (z - PEARL.z) / 40) < 1) h = 3;   // Ford Island
  if (Math.abs(x - 40) < 30 && z > PEARL.z && z < 1400) h = Math.min(h, -6);   // harbour channel to the sea
  return Math.min(TERRAIN_PEAK, h);
}

// Seto Inland Sea: wooded islands and peninsulas around a sheltered harbour.
function setoHeight(x, z) {
  const px = x / 6 + 400, pz = z / 6 - 250, n = fbm(px * 0.011, pz * 0.011) + 0.4 * fbm(px * 0.04 + 3, pz * 0.04) - 0.74;
  let h = n > 0 ? Math.min(TERRAIN_PEAK, Math.pow(n / 0.4, 1.3) * TERRAIN_PEAK) : n * 120;
  if (Math.hypot((x - 200) / 260, (z - 700) / 160) < 1) h = Math.min(h, -10);   // Kure harbour
  return h;
}

// Belgium in winter: flat farmland, a few low ridges and woods, a river.
function lowlandsHeight(x, z) {
  const river = Math.abs(x - 600 - 200 * Math.sin(z / 600));
  return river < 18 ? -3 : 3 + 14 * Math.pow(fbm(x * 0.0018 + 2, z * 0.0018 + 5), 2) + 2 * fbm(x * 0.02, z * 0.02);
}

// The Yalu: mountains on both sides, the river winding between them, the Yellow Sea to the west.
function yaluHeight(x, z) {
  const rz = -600 + 140 * Math.sin(x / 520) + 60 * Math.sin(x / 210), rd = Math.abs(z - rz);
  if (x < -1900 + 200 * fbm(z * 0.002, 1)) return Math.max(-50, (x + 1900) * 0.15);
  const m = Math.pow(fbm(x * 0.0035 + 8, z * 0.0035 + 2), 1.6) * 95 + 6 * fbm(x * 0.03, z * 0.03);
  return Math.min(TERRAIN_PEAK, rd < 16 ? -4 : m * smooth(16, 160, rd) + 2);
}

// The Red River delta: flat paddy land, the river curving past Hanoi, limestone karst towers in the west, the gulf in the east.
export const hongX = (z) => 90 + 140 * Math.sin((z - 700) / 520) + 40 * Math.sin(z / 190);
function deltaHeight(x, z) {
  if (x > 2300 + 150 * fbm(z * 0.002, 4)) return Math.max(-40, -(x - 2300) * 0.12);
  const rd = Math.abs(x - hongX(z));
  if (rd < 22) return -4;
  let h = 1.6 + 1.2 * fbm(x * 0.01, z * 0.01);
  if (x < -1100) { const k = fbm(x * 0.012 + 3, z * 0.012); h += smooth(0.55, 0.7, k) * 55 * smooth(-1100, -1500, x); }
  return Math.min(TERRAIN_PEAK, h * smooth(22, 40, rd) + (rd < 40 ? 0.5 : 0));
}

// Fiction: a polar ice sheet split by dark open-water leads, with pressure ridges.
function arcticHeight(x, z) {
  const lead = Math.abs(fbm(x * 0.0012 + 1, z * 0.0012 + 7) - 0.5);
  if (lead < 0.025) return -6;
  return 3 + 10 * smooth(0.025, 0.08, lead) + 18 * Math.pow(Math.abs(fbm(x * 0.006, z * 0.006) - 0.5) * 2, 3) + 1.5 * fbm(x * 0.05, z * 0.05);
}

// Fiction: a round sea city on reclaimed land, flat so the towers stand out.
export const ARCOLOGY = { x: 0, z: 700 };
function megacityHeight(x, z) {
  const r = Math.hypot(x - ARCOLOGY.x, z - ARCOLOGY.z);
  return r < 1000 ? 2.5 : Math.max(-50, 2.5 - (r - 1000) * 0.25);
}

const HEIGHTS = { pacific: pacificHeight, channel: channelHeight, oahu: oahuHeight, seto: setoHeight, lowlands: lowlandsHeight, yalu: yaluHeight, delta: deltaHeight, arctic: arcticHeight, megacity: megacityHeight };

// Height above sea level in world units; negative values are depth below the surface.
export function terrainHeight(x, z) {
  return (HEIGHTS[current] || straitHeight)(x, z);
}
