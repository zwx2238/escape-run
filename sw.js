// Service worker: precache the app shell so the game works fully offline.
// Bump CACHE when files change to invalidate the old cache.
const CACHE = "escape-run-v6";

const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/icon.svg",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "src/ui/styles.css",
  "src/ui/dom.js",
  "src/main.js",
  "src/util.js",
  "src/engine/renderer.js",
  "src/engine/loop.js",
  "src/engine/input.js",
  "src/engine/audio.js",
  "src/engine/voice.js",
  "src/engine/particles.js",
  "src/progress/save.js",
  "src/progress/settings.js",
  "src/progress/mastery.js",
  "src/progress/scheduler.js",
  "src/progress/daily.js",
  "src/progress/quests.js",
  "src/progress/achievements.js",
  "src/skills/index.js",
  "src/skills/counting.js",
  "src/skills/comparison.js",
  "src/skills/arithmetic.js",
  "src/skills/patterning.js",
  "src/skills/bonds.js",
  "src/game/runner.js",
  "src/game/hud.js",
  "src/game/menu.js",
  "src/game/onboarding.js",
  "src/game/mascot.js",
  "src/game/teach.js",
  "src/game/map.js",
  "src/game/garage.js",
  "src/game/goals.js",
  "src/game/trophies.js",
  "src/game/balloons.js",
  "src/game/reveal.js",
  "src/game/results.js",
  "src/game/parentzone.js",
  "src/game/cosmetics.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Cache-first with network fallback + runtime caching for anything missed.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            return res;
          })
          .catch(() => caches.match("index.html"))
    )
  );
});
