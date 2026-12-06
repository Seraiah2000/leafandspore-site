/* Leaf & Spore offline support (for the website/app build; the claude.ai viewer doesn't allow service workers).
   Saved up front: the app, thumbnails, lookalike and tree photos (needed for ID without signal). Your region's map,
   shading and full-size photos are saved the first time you open them. App shell and photos: cache first. Map data (grid.json): network first, so weekly updates arrive,
   falling back to the saved copy in the woods. */
const V = 'ls-v34';
const SHELL = ['./', 'index.html', 'info.js', 'regions.json', 'places.json', 'terrain.json', 'credits.json',
  ...['chanterelle','black_trumpet','hedgehog','lions_mane','king_bolete','morel','pacific_golden','white_chanterelle','spring_king','candy_cap','chicken','yellowfoot','lobster','cauliflower','oyster','hen'].map(k => 'thumbs/' + k + '.jpg'),
  'manifest.webmanifest', ...['jackolantern','false_morel','verpa','red_bolete','false_chanterelle','death_cap','destroying_angel','woolly_chanterelle','bitter_bolete','galerina','yellow_milkcap','dyers_polypore'].map(t => 'look/' + t + '.jpg'), ...['coast_live_oak','tanoak','madrone','monterey_pine','bishop_pine','redwood','douglas_fir','white_fir','ponderosa_pine','jeffrey_pine','sugar_pine','red_fir','black_oak','sitka_spruce','western_hemlock','shore_pine'].map(t => 'trees/' + t + '.jpg'), 'icon-192.png', 'icon-512.png', 'favicon.png', 'logo-mark.png', 'stamp.png',
  ...['newsreader-latin-500-normal','newsreader-latin-600-normal','newsreader-latin-400-italic','newsreader-latin-500-italic','instrument-sans-latin-400-normal','instrument-sans-latin-500-normal','instrument-sans-latin-600-normal'].map(f => 'fonts/' + f + '.woff2')];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !fonts) return;
  if (/\.json(\.gz)?$/.test(u.pathname)) {   // map data and region files: network first, saved copy offline
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request)));
    return;
  }
  /* the page itself and its small files: newest from the network (skipping the browser cache), saved copy when there's no signal */
  if (e.request.mode === 'navigate' || /(\/|\.html|\.js|\.webmanifest)$/.test(u.pathname)) {
    const net = fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok){ const c = r.clone(); caches.open(V).then(x => x.put(e.request.mode === 'navigate' ? 'index.html' : e.request, c)); } return r; });
    const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => caches.match(e.request, {ignoreSearch: true}).then(h => h || (e.request.mode === 'navigate' ? caches.match('index.html') : null)));
    e.respondWith(Promise.race([net.catch(() => null), slow]).then(r => r || net).catch(() => caches.match(e.request, {ignoreSearch: true}).then(h => h || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); }
    return r;
  }).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
