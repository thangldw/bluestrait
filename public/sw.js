// Offline play. The build fills in BUILD and FILES (vite.config.mjs), so every release has its own cache holding all of its files:
// one online visit is enough to play offline, and a page never meets another release's assets.
const BUILD = "dev", FILES = [];
const PREFIX = "bluestrait-", CACHE = PREFIX + BUILD;
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", ...FILES].map((url) => new Request(url, { cache: "no-cache" })))).then(() => self.skipWaiting())); });
// Other sites on this address keep caches here too: only this game's old ones may go.
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => (
    req.mode === "navigate"
      ? fetch(req).catch(() => c.match("./"))   // the newest page when online, this release's page when not
      : c.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }))
  )));
});
