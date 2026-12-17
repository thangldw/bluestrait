import { test } from "node:test";
import assert from "node:assert/strict";
import { applySave, collectSave, parseSave, saveFileName } from "../src/saveFile.js";

function memoryStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    get length() { return map.size; },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    dump: () => Object.fromEntries(map),
  };
}

test("export keeps only strait-* keys and round-trips through import", () => {
  const source = memoryStorage({ "strait-best": "1200", "strait-pilot": '{"xp":40}', "other-app": "x" });
  const file = collectSave(source, new Date("2026-12-12T00:00:00Z"));
  assert.deepEqual(Object.keys(file.data).sort(), ["strait-best", "strait-pilot"]);
  const target = memoryStorage({ "strait-best": "10", "strait-old": "gone", "other-app": "keep" });
  assert.equal(applySave(target, parseSave(JSON.stringify(file))), 2);
  assert.deepEqual(target.dump(), { "strait-best": "1200", "strait-pilot": '{"xp":40}', "other-app": "keep" });
});

test("import rejects files that are not a save and ignores foreign keys", () => {
  assert.throws(() => parseSave("not json"), /not-json/);
  assert.throws(() => parseSave(JSON.stringify({ format: "other", version: 1, data: {} })), /not-a-save/);
  assert.throws(() => parseSave(JSON.stringify({ format: "bluestrait-save", version: 1, data: { evil: "x" } })), /empty/);
  const data = parseSave(JSON.stringify({ format: "bluestrait-save", version: 1, data: { "strait-best": "5", evil: "x", "strait-n": 3 } }));
  assert.deepEqual(data, { "strait-best": "5" });
});

test("the file name carries the date", () => {
  assert.equal(saveFileName(new Date("2026-12-12T09:00:00Z")), "bluestrait-save-2026-12-12.json");
});
