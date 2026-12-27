// Offline play. The build fills in BUILD and FILES (vite.config.mjs), so every release has its own cache holding all of its files:
// one online visit is enough to play offline, and a page never meets another release's assets.
const BUILD = "92a2cc215614", FILES = ["./assets/App-DzbD_332.js","./assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2","./assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2","./assets/barlow-condensed-latin-ext-600-normal-18ESti3H.woff2","./assets/barlow-condensed-latin-ext-700-normal-CwuXbfVR.woff2","./assets/barlow-condensed-vietnamese-600-normal-A5AYRdjN.woff2","./assets/barlow-condensed-vietnamese-700-normal-DYeBwlKR.woff2","./assets/index-OlSFff5j.css","./assets/index-t9rcJ9yk.js","./assets/noto-sans-latin-400-normal-BTkUljjl.woff2","./assets/noto-sans-latin-ext-400-normal-CVf-LbaS.woff2","./assets/noto-sans-vietnamese-400-normal-D2wP-Vm-.woff2","./assets/react-CvtMazkZ.js","./assets/rolldown-runtime-Dl_DZoUm.js","./assets/three-rINe7xJd.js","./icon-192.png","./icon-512.png","./manifest.webmanifest","./support-tokens.css"];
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
