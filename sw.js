const CACHE_NAME = 'rellik-fight-v0.8.4';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/stage-barzinho.webp',
  './assets/crowd-left.webp',
  './assets/crowd-left-arm.webp',
  './assets/crowd-right.webp',
  './assets/crowd-right-arm.webp',
  './assets/bar-table.webp',
  './assets/caramelo.webp',
  './assets/caramelo-tail.webp',
  './assets/sfx/guard_crush.ogg',
  './assets/sfx/guard_heavy.ogg',
  './assets/sfx/guard_light.ogg',
  './assets/sfx/hit_counter.ogg',
  './assets/sfx/hit_ground_slam.ogg',
  './assets/sfx/hit_heavy.ogg',
  './assets/sfx/hit_launcher.ogg',
  './assets/sfx/hit_light.ogg',
  './assets/sfx/hit_medium.ogg',
  './assets/sfx/hit_sweep.ogg',
  './assets/sfx/movement_dash_back.ogg',
  './assets/sfx/movement_dash_forward.ogg',
  './assets/sfx/movement_getup.ogg',
  './assets/sfx/movement_jump.ogg',
  './assets/sfx/movement_knockdown.ogg',
  './assets/sfx/movement_land.ogg',
  './assets/sfx/movement_step_01.ogg',
  './assets/sfx/movement_step_02.ogg',
  './assets/sfx/special_clash.ogg',
  './assets/sfx/special_fireball_cast.ogg',
  './assets/sfx/special_fireball_hit.ogg',
  './assets/sfx/special_hyper_finish.ogg',
  './assets/sfx/special_optic_beam.ogg',
  './assets/sfx/special_beam_tick.ogg',
  './assets/sfx/special_super_flash.ogg',
  './assets/sfx/ui_confirm.ogg',
  './assets/sfx/ui_cursor.ogg',
  './assets/sfx/whoosh_heavy.ogg',
  './assets/sfx/whoosh_light.ogg',
  './assets/sfx/whoosh_medium.ogg',
  './assets/sfx/whoosh_special.ogg',
  './styles/main.css',
  './src/main.js',
  './src/constants.js',
  './src/audio.js',
  './src/hud-editor.js',
  './src/input.js',
  './src/fighter.js',
  './src/renderer.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
