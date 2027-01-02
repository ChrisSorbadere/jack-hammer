const CACHE_VERSION = 'jh-0.103.0';
const ASSET_CACHE = 'jh-assets-3';      // modèles, textures, sons : gardés d'une version à l'autre
const ASSETS = ['./', './index.html', './style.css', './manifest.json', './favicon.ico', './icons/icon-192.png', './icons/favicon-32.png',
  './js/main.js', './js/level.js', './js/physics.js', './js/player.js', './js/input.js', './js/tactile.js', './js/tactile-ui.js', './js/partage.js', './js/maj.js', './js/incidents.js',
  './lib/three.module.js', './lib/three.core.js', './js/assets.js', './js/meubles.js', './js/atelier-meubles.js', './js/sieges.js', './js/auto.js', './js/liberer.js', './js/repere.js', './js/habillage.js', './js/vaisseau-ciel.js', './js/aides.js', './js/perf.js', './js/levelmesh.js', './js/levels/test-street.js', './js/levels/niveau-1.js', './js/levels/secret-1.js', './js/levels/niveau-2.js', './js/levels/niveau-3.js', './js/levels/niveau-4.js', './js/levels/boss.js', './js/world.js', './js/triggers.js', './js/barrels.js', './js/sectors.js', './js/zones.js', './js/save.js', './js/difficulty.js', './js/summary.js', './js/voice.js', './js/music.js', './js/textures.js', './js/mirrors.js', './js/usables.js', './js/levels/index.js', './js/worldmesh.js', './js/bindings.js', './js/controls-ui.js', './js/enemies.js', './js/weapons.js', './js/combat.js', './js/fx.js', './js/sfx.js', './js/ai.js', './js/projectiles.js', './js/grenades.js', './js/breakables.js', './js/medals.js', './js/mines.js', './js/marteau.js', './js/atelier.js', './js/armes.js', './js/items.js', './js/automap.js', './js/arenas.js', './js/turret.js', './js/water.js', './js/stats.js', './js/pickups.js', './js/pickupmesh.js', './js/loot.js', './js/feeding.js', './js/style.js', './js/chatter.js', './js/upgrades.js', './js/mood.js', './js/hud.js', './js/jack.js', './js/decals.js', './js/minimap.js', './js/robots.js', './js/furnish.js', './js/story.js', './js/weather.js',
  './lib/addons/loaders/GLTFLoader.js', './lib/addons/utils/BufferGeometryUtils.js', './lib/addons/utils/SkeletonUtils.js', './lib/addons/objects/Reflector.js', './lib/addons/geometries/RoundedBoxGeometry.js', './lib/addons/environments/RoomEnvironment.js'];

// Code (HTML, JS, manifest) : réseau d'abord, en revalidant le cache HTTP → toujours la dernière version en ligne.
// Modèles, textures, bibliothèques : cache d'abord (lourds, changent rarement).
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
// Stockage partagé avec les autres applis de chrissorbadere.github.io : n'effacer que ses propres caches
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('jh-') && k !== CACHE_VERSION && k !== ASSET_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/tests/')) return;
  // listes des voix et musiques (index.json) : traitées comme le code, pour voir arriver les nouveaux fichiers
  const heavy = (url.pathname.includes('/assets/') || url.pathname.includes('/lib/')) && !url.pathname.endsWith('/index.json');
  if (heavy) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(url.pathname.includes('/lib/') ? CACHE_VERSION : ASSET_CACHE).then(c => c.put(e.request, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    const copy = res.clone(); caches.open(CACHE_VERSION).then(c => c.put(e.request, copy)); return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
