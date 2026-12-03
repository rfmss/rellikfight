const CACHE_NAME = 'rellik-fight-v0.3.1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/stage-barzinho.webp',
  './assets/sfx/hit_light_1.ogg',
  './assets/sfx/hit_light_2.ogg',
  './assets/sfx/hit_medium.ogg',
  './assets/sfx/hit_heavy_1.ogg',
  './assets/sfx/hit_heavy_2.ogg',
  './assets/sfx/ground_slam.ogg',
  './assets/sfx/block.ogg',
  './assets/sfx/whiff_light.ogg',
  './assets/sfx/whiff_heavy.ogg',
  './assets/sfx/launcher.ogg',
  './assets/sfx/hadouken.ogg',
  './assets/sfx/hyper_beam.ogg',
  './assets/sfx/hyper_finish.ogg',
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
