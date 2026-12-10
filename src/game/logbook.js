// Pilot's logbook: every aircraft type you have flown or shot down. Pure; App.jsx stores the list of ids.
import { AIRCRAFT } from "./aircraft.js";

export const cleanLogbook = (value) => (Array.isArray(value) ? [...new Set(value.filter((id) => Number.isInteger(id) && AIRCRAFT[id]))].sort((a, b) => a - b) : []);

// Aircraft a run adds: the one flown plus each type shot down. Returns the new list and the ids that are new.
export function logRun(list, run, flownId) {
  const owned = new Set(cleanLogbook(list)), added = [];
  for (const id of [flownId, ...(run.types || [])]) if (Number.isInteger(id) && AIRCRAFT[id] && !owned.has(id)) { owned.add(id); added.push(id); }
  return { list: [...owned].sort((a, b) => a - b), added };
}
