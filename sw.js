const CACHE_VERSION = 'jh-0.20.0';
const ASSETS = ['./', './index.html', './style.css', './manifest.json',
  './js/main.js', './js/level.js', './js/physics.js', './js/player.js', './js/input.js',
  './lib/three.module.js', './lib/three.core.js', './js/assets.js', './js/perf.js', './js/levelmesh.js', './js/levels/test-street.js', './js/world.js', './js/triggers.js', './js/barrels.js', './js/sectors.js', './js/zones.js', './js/save.js', './js/difficulty.js', './js/summary.js', './js/voice.js', './js/music.js', './js/levels/index.js', './js/worldmesh.js', './js/bindings.js', './js/controls-ui.js', './js/enemies.js', './js/weapons.js', './js/combat.js', './js/fx.js', './js/sfx.js', './js/ai.js', './js/projectiles.js', './js/stats.js', './js/pickups.js', './js/pickupmesh.js',
  './lib/addons/loaders/GLTFLoader.js', './lib/addons/utils/BufferGeometryUtils.js', './lib/addons/utils/SkeletonUtils.js'];

// Code (HTML, JS, manifest) : réseau d'abord, en revalidant le cache HTTP → toujours la dernière version en ligne.
// Modèles, textures, bibliothèques : cache d'abord (lourds, changent rarement).
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/tests/')) return;
  const heavy = url.pathname.includes('/assets/') || url.pathname.includes('/lib/');
  if (heavy) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(e.request, copy)); return res;
    })));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(e.request, copy)); return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
