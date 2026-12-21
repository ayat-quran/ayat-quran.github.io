// Offline-Speicher: App-Dateien zuerst aus dem Netz (damit Updates sofort kommen), sonst aus dem Cache.
const VERSION = 'ayat-v26';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'quran.js', 'audio.js', 'prayer.js', 'mosques.js', 'learn.js', 'ramadan.js', 'path.js', 'card.js', 'theme.js', 'stats.js', 'moments.js', 'recap.js', 'i18n.js', 'lang-en.js', 'lang-tr.js', 'lang-ar.js', 'translit.js', 'learn-data.js', 'poses.js', 'learn3d.js', 'manifest.webmanifest',
  'data/surahs.json', 'data/quran-uthmani.txt', 'data/languages.json', 'fonts/amiri-quran-arabic.woff2', 'vendor/adhan.esm.min.js', 'vendor/three.module.min.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => (k.startsWith('ayat-v') && k !== VERSION) || k === 'ayat-text-v1').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const res = await Promise.race([fetch(req), timeout(4000)]);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return (await cache.match(req, { ignoreSearch: true }))
        || (req.mode === 'navigate' && await cache.match('index.html'))
        || new Response('Offline', { status: 503 });
    }
  })());
});
