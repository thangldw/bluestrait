// Graphics levels, the first guess for a device, and the governor that keeps the frame rate up. Pure: no DOM, no three.js.

// dpr: render resolution cap. samples: multisampling. bloom: blur levels (0 = none). lite: cheaper shaders and HUD without glow.
// rays: sun shafts. land: draw every n-th terrain sample. puffs: per cloud. fx: share of smoke puffs. fps: frame rate cap on fast screens (0 = none).
export const QUALITY = {
  min: { dpr: 0.75, samples: 0, bloom: 0, lite: true, land: 4, shadow: 0, puffs: 2, trees: false, fx: 0.4, overlay: 1, fps: 60 },
  low: { dpr: 1, samples: 2, bloom: 3, lite: true, land: 2, shadow: 0, puffs: 4, trees: false, fx: 0.7, overlay: 1.5, fps: 60 },
  medium: { dpr: 1.5, samples: 4, bloom: 5, lite: false, land: 1, shadow: 0, puffs: 7, trees: true, fx: 1, overlay: 2, fps: 60 },
  high: { dpr: 2, samples: 4, bloom: 5, lite: false, land: 1, shadow: 1024, puffs: 7, trees: true, rays: true, fx: 1, overlay: 2, fps: 0 },
  ultra: { dpr: 2, samples: 4, bloom: 5, lite: false, land: 1, shadow: 2048, puffs: 12, trees: true, rays: true, fx: 1, overlay: 2, fps: 0 },
};
export const LEVELS = Object.keys(QUALITY);
export const isLevel = (id) => LEVELS.includes(id);
export const lowerLevel = (id) => LEVELS[LEVELS.indexOf(id) - 1] ?? null;

// Where Automatic starts, from what the browser tells about the device; the governor corrects it from there.
export function guessLevel({ coarse = false, memory, cores, gpu = "" } = {}) {
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu)) return "min";
  if (memory <= 2 || cores <= 2 || /mali-(4|t)|adreno \(tm\) [2-5]\d\d|powervr/i.test(gpu)) return "low";
  if (coarse || memory <= 4 || /intel.*(hd|uhd) graphics|gma/i.test(gpu)) return "medium";
  return "high";
}

const WINDOW = 1.5, SETTLE = 2, RAISE_AFTER = 20, MIN_SCALE = 0.6;
// Fed with real frame times. Two slow stretches in a row lower the resolution and, once that is used up, ask for the next level down.
// Resolution comes back after a long smooth stretch, but never to a scale that was already too slow, so it does not see-saw.
export function createGovernor() {
  let scale = 1, ceiling = 1, sum = 0, n = 0, slow = 0, smooth = 0, wait = SETTLE;
  const restart = () => { sum = n = slow = smooth = 0; wait = SETTLE; };
  return {
    get scale() { return scale; },
    reset() { scale = ceiling = 1; restart(); },
    // Returns null, { scale } or { lower: true }.
    feed(seconds, target = 60) {
      if (!(seconds > 0) || seconds > 0.5) return null;   // the tab was away
      if (wait > 0) { wait -= seconds; return null; }
      sum += seconds; n++;
      if (sum < WINDOW) return null;
      const fps = n / sum; sum = n = 0;
      if (fps >= target * 0.8) {
        slow = 0; smooth = fps >= target * 0.95 ? smooth + WINDOW : 0;
        const next = Math.min(1, scale / 0.85);
        if (smooth < RAISE_AFTER || scale >= 1 || next > ceiling + 1e-6) return null;
        scale = next; restart(); return { scale };
      }
      smooth = 0; if (++slow < 2) return null;
      if (fps < target * 0.45 || scale <= MIN_SCALE) { const lower = { lower: true }; if (scale > MIN_SCALE) { ceiling = scale * 0.85; scale = Math.max(MIN_SCALE, scale * 0.7); lower.scale = scale; } restart(); return lower; }
      ceiling = scale * 0.9; scale = Math.max(MIN_SCALE, scale * 0.85); restart(); return { scale };
    },
  };
}
