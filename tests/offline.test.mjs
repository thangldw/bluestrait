import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const dist = new URL("../dist/client/", import.meta.url), sw = readFileSync(new URL("sw.js", dist), "utf8");

// The built worker run against a stand-in for the browser's cache storage.
function worker(names) {
  const handlers = {}, stores = new Map(names.map((n) => [n, []])), jobs = [];
  const caches = { open: async (n) => { if (!stores.has(n)) stores.set(n, []); return { addAll: async (list) => stores.get(n).push(...list.map((r) => r.url)) }; }, keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) };
  vm.runInNewContext(sw, { caches, URL, Request: class { constructor(url) { this.url = url; } }, self: { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting() {}, clients: { claim() {} } } });
  return { stores, fire: async (type) => { handlers[type]({ waitUntil: (p) => jobs.push(p) }); await Promise.all(jobs); } };
}

test("one visit stores the page and every script, style and font it needs", async () => {
  const w = worker([]); await w.fire("install");
  const [name, files] = [...w.stores][0];
  assert.match(name, /^bluestrait-[0-9a-f]{12}$/); assert.ok(files.includes("./"));
  for (const f of readdirSync(new URL("assets/", dist))) if (!f.endsWith(".woff")) assert.ok(files.includes(`./assets/${f}`), f);
  for (const f of files.slice(1)) assert.ok(existsSync(new URL(f, dist)), f);
});

test("a new release removes this game's old caches and nobody else's", async () => {
  const w = worker(["bluestrait-v1", "another-game-v3"]); await w.fire("install"); await w.fire("activate");
  assert.ok(!w.stores.has("bluestrait-v1")); assert.ok(w.stores.has("another-game-v3")); assert.equal(w.stores.size, 2);
});

test("the share picture named by the page is in the build", () => {
  const html = readFileSync(new URL("index.html", dist), "utf8"), name = /og:image" content="https:\/\/thangldw\.github\.io\/bluestrait\/([^"]+)"/.exec(html)?.[1];
  assert.ok(name && existsSync(new URL(name, dist)));
});
