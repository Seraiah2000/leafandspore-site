/* Leaf & Spore course: works without signal.
   The app shell is saved on install. Each region's photos are saved when the app asks (after a region is picked).
   Everything else is saved the first time it loads. Bump VERSION when the course changes. */
const VERSION = 'ls-course-v104';
const SHELL = ['./', 'index.html', 'app.js', 'course-data.js', 'states.js', 'install.js', 'desktop.js', 'manifest.webmanifest',
  'img/app-icons/icon-192.png', 'img/app-icons/icon-512.png', 'img/mark.png',
  'img/fonts/fraunces-latin-700-normal.woff2', 'img/fonts/fraunces-latin-900-normal.woff2',
  'img/fonts/nunito-latin-600-normal.woff2', 'img/fonts/nunito-latin-800-normal.woff2', 'img/fonts/nunito-latin-900-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const page = r.mode === 'navigate' || /\.(html|js|webmanifest)$/.test(new URL(r.url).pathname);
  // pages and code: network first so updates show up, cache when offline. photos and fonts: cache first.
  e.respondWith(page
    ? fetch(r).then(res => { const c = res.clone(); caches.open(VERSION).then(k => k.put(r, c)); return res; }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html')))
    : caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(k => k.put(r, c)); } return res; })));
});
// the app sends the list of files a region needs; reply with progress
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'save-region') return;
  const src = e.source;
  e.waitUntil(caches.open(VERSION).then(async c => {
    let n = 0;
    for (const u of d.files) {
      try { if (!(await c.match(u))) await c.add(u); } catch (err) {}
      n++; if (n % 10 === 0 || n === d.files.length) src.postMessage({ type: 'saved', region: d.region, n, total: d.files.length });
    }
  }));
});
