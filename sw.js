// Service worker — keeps the game installable & offline while making sure a new
// deploy actually reaches players (no "clear site data" needed).
//
// Strategy per resource type:
//   • HTML navigations      → network-first (fresh entry point online, cached
//                             shell offline) with a short timeout.
//   • JS / CSS / JSON       → stale-while-revalidate (instant + self-refreshing;
//                             the next load is always current).
//   • audio / images / font → cache-first (large, stable; stay fast & offline).
//
// Bump VERSION to proactively surface the in-app "update" toast. Even without a
// bump, stale-while-revalidate self-heals within one reload, so the worst case
// is "one reload behind", never "permanently stale".
const VERSION = "v7";
const SHELL_CACHE = `escape-run-shell-${VERSION}`;
const RUNTIME_CACHE = `escape-run-runtime-${VERSION}`;

// Core files precached so a freshly-installed PWA works offline immediately.
// (Audio is intentionally excluded — it's fetched and cached on first use.)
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
  "src/engine/update.js",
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

self.addEventListener("install", (event) => {
  // Precache the shell, but don't skipWaiting — the page decides when to update.
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)));
});

// The page posts this when the user taps "update".
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

const isHTML = (req) =>
  req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
const isMedia = (url) => /\.(mp3|ogg|wav|png|svg|jpe?g|webp|gif|woff2?)$/i.test(url.pathname);

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // don't touch cross-origin

  if (isHTML(req)) event.respondWith(networkFirst(req));
  else if (isMedia(url)) event.respondWith(cacheFirst(req));
  else event.respondWith(staleWhileRevalidate(req));
});

function cacheable(res) {
  return res && res.status === 200 && res.type === "basic";
}

async function put(req, res) {
  if (cacheable(res)) {
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(req, res.clone());
  }
  return res;
}

// Network-first with timeout + offline fallback — for HTML navigations.
async function networkFirst(req, timeoutMs = 4000) {
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), timeoutMs)),
    ]);
    return await put(req, res);
  } catch {
    return (await caches.match(req)) || (await caches.match("index.html")) || Response.error();
  }
}

// Cache-first — for large, stable media.
async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  try {
    return await put(req, await fetch(req));
  } catch {
    return Response.error();
  }
}

// Stale-while-revalidate — for JS/CSS/JSON. Serve cache now, refresh for next time.
async function staleWhileRevalidate(req) {
  const cached = await caches.match(req);
  const network = fetch(req)
    .then((res) => put(req, res))
    .catch(() => null);
  return cached || (await network) || Response.error();
}
