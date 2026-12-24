// Offline-Speicher: App-Dateien zuerst aus dem Netz (damit Updates sofort kommen), sonst aus dem Cache.
const VERSION = 'ayat-v54';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'quran.js', 'audio.js', 'playlists.js', 'prayer.js', 'mosques.js', 'learn.js', 'ramadan.js', 'path.js', 'card.js', 'theme.js', 'stats.js', 'moments.js', 'recap.js', 'i18n.js', 'lang-en.js', 'lang-tr.js', 'lang-ar.js', 'translit.js', 'learn-data.js', 'poses.js', 'learn3d.js', 'adhkar.js', 'mushaf.js', 'feed.js', 'data/pages.json', 'data/tajweed.json', 'names-data.js', 'duas-data.js', 'manifest.webmanifest',
  'data/surahs.json', 'data/quran-uthmani.txt', 'data/languages.json', 'fonts/amiri-quran-arabic.woff2', 'vendor/adhan.esm.min.js', 'vendor/three.module.min.js', 'audio/prayer/takbir.mp3', 'audio/prayer/istiftah.mp3', 'audio/prayer/taawwudh.mp3', 'audio/prayer/basmala.mp3', 'audio/prayer/amin.mp3', 'audio/prayer/ruku.mp3', 'audio/prayer/sami.mp3', 'audio/prayer/rabbana.mp3', 'audio/prayer/sujud.mp3', 'audio/prayer/jalsa.mp3', 'audio/prayer/tashahhud.mp3', 'audio/prayer/salawat.mp3', 'audio/prayer/salam.mp3', 'audio/wudu/bismillah.mp3', 'audio/wudu/shahada.mp3',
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
