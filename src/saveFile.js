// Pilot save as a file: every "strait-*" setting and progress key, so a pilot can move to another browser or device.
// Import only writes keys with that prefix and string values; anything else in the file is ignored.
export const SAVE_PREFIX = "strait-";
const FORMAT = "bluestrait-save";

export function collectSave(storage, now = new Date()) {
  const data = {};
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key && key.startsWith(SAVE_PREFIX)) data[key] = storage.getItem(key);
  }
  return { format: FORMAT, version: 1, exportedAt: now.toISOString(), data };
}

export function parseSave(text) {
  let file;
  try { file = JSON.parse(text); } catch { throw new Error("not-json"); }
  if (!file || file.format !== FORMAT || file.version !== 1 || typeof file.data !== "object" || file.data === null) throw new Error("not-a-save");
  const entries = Object.entries(file.data).filter(([key, value]) => key.startsWith(SAVE_PREFIX) && typeof value === "string" && value.length <= 200_000);
  if (!entries.length) throw new Error("empty");
  return Object.fromEntries(entries);
}

// Replaces the current save: old strait-* keys that the file doesn't have are removed, so the result matches the file.
export function applySave(storage, data) {
  const stale = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key && key.startsWith(SAVE_PREFIX) && !(key in data)) stale.push(key);
  }
  stale.forEach((key) => storage.removeItem(key));
  Object.entries(data).forEach(([key, value]) => storage.setItem(key, value));
  return Object.keys(data).length;
}

export function saveFileName(now = new Date()) {
  return `bluestrait-save-${now.toISOString().slice(0, 10)}.json`;
}
