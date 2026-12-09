// Pure terrain: shared by the renderer (mesh, sea depth) and the simulation (where ships may sail).
export const hash2 = (ix, iy) => { let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function valueNoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y) { let a = 0.5, s = 0; for (let i = 0; i < 4; i++) { s += a * valueNoise(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 7.1; a *= 0.5; } return s; }
export const TERRAIN_PEAK = 58;
// Height above sea level in world units; negative values are depth below the surface.
export function terrainHeight(x, z) {
  const px = x / 7, pz = z / 7, h = fbm(px * 0.011, pz * 0.011) + 0.45 * fbm(px * 0.037 + 9, pz * 0.037 + 9) - 0.84;
  return h > 0 ? Math.min(TERRAIN_PEAK, Math.pow(h / 0.42, 1.25) * TERRAIN_PEAK) : h * 120;
}

