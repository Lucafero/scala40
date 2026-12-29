// Tiene l'app salvata sul telefono, così si apre anche senza rete.
// La copia nuova NON si attiva da sola: resta in attesa e parte solo quando
// Luca o Michela toccano "Nuova versione disponibile" (messaggio SKIP_WAITING),
// così la pagina non si ricarica mai mentre si segnano i punti.
const VERSION = '202612291532';
const CACHE = `scala40-${VERSION}`;
const FILES = ['./', 'index.html', `app.js?v=${VERSION}`, 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('scala40-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Firebase e font passano diretti
  if (e.request.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    // Con rete prende la versione nuova, senza rete quella salvata. Vale anche
    // per il controllo "c'è una versione nuova?", che legge index.html: dalla
    // copia salvata vedrebbe sempre la versione vecchia.
    e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then((r) => r || caches.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
