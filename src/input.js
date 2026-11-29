// Decide whether a global key handler should leave this key to the focused element.
export function shouldIgnoreKey(event) {
  const target = event.target;
  if (target?.closest?.("input, a, select, textarea")) return true;
  // Buttons keep native Enter/Space activation; flight keys still work while one is focused.
  return Boolean(target?.closest?.("button")) && (event.key === "Enter" || event.code === "Space");
}

// The nose follows the cursor: its offset from the centre of the view, as a fraction of a circle that fits the shorter side.
export function steerFromPointer(px, py, width, height) {
  const r = Math.max(1, Math.min(width, height) * 0.42), unit = (v) => (Number.isFinite(v) ? Math.min(1, Math.max(-1, v)) : 0);
  return { ix: unit((px - width / 2) / r), iy: unit((py - height / 2) / r) };
}
