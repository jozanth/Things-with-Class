/* Service worker estático do Laboratório de POO.
   A lista de assets é explícita: ao adicionar um arquivo novo, inclua-o aqui
   e incremente CACHE_VERSION para publicar uma nova versão. */
const CACHE_VERSION = 'poo-lab-v1';
const ASSETS = [
  'index.html',
  'tests.html',
  '404.html',
  'manifest.webmanifest',
  'css/base.css',
  'css/layout.css',
  'css/components.css',
  'js/engine/errors.js',
  'js/engine/mro.js',
  'js/engine/values.js',
  'js/engine/runtime.js',
  'js/engine/snapshot.js',
  'js/labs/models.js',
  'js/labs/stations.js',
  'js/labs/missions.js',
  'js/labs/glossary.js',
  'js/labs/scenarios.js',
  'js/labs/credits.js',
  'js/labs/test-suites.js',
  'js/ui/app.js',
  'js/ui/router.js',
  'js/ui/lab-view.js',
  'js/ui/controls.js',
  'js/ui/inspector.js',
  'js/ui/code-map.js',
  'js/ui/trace.js',
  'js/ui/theme.js',
  'js/ui/progress.js',
  'js/ui/pwa.js',
  'js/ui/storage.js',
  'js/ui/dom.js',
  'js/ui/test-runner.js',
  'icons/favicon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      const scope = self.registration.scope;
      await cache.addAll(ASSETS.map((path) => new URL(path, scope).href));
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('poo-lab-') && key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    const fallback = await caches.match(new URL('index.html', self.registration.scope).href);
    if (fallback) return fallback;
    return new Response(
      '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Offline</title>' +
        '<body style="font-family:system-ui;padding:2rem"><h1>Laboratório offline</h1>' +
        '<p>O shell ainda não está disponível neste navegador. Conecte-se uma vez para baixar a aplicação.</p></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_VERSION);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('Recurso indisponível offline.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(cacheFirst(request));
  }
});
