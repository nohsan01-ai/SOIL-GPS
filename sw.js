// オフライン用キャッシュ。アプリ/データを更新したら VERSION を上げる
const VERSION = 'soilgps-v2';
const FILES = ['./', './index.html', './muni.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// ネット優先（最新版を取得）→ 圏外・電波が弱く4秒で応答がなければキャッシュ
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const cached = () => caches.match(e.request, {ignoreSearch: true});
  const net = fetch(e.request).then(r => {
    if (r.ok && new URL(e.request.url).origin === location.origin) {
      const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp));
    }
    return r;
  });
  const timeout = new Promise(res => setTimeout(res, 4000)).then(cached);
  e.respondWith(
    Promise.race([net, timeout]).then(r => r || net).catch(() => cached())
      .then(r => r || net)
  );
});
