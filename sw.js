// VERSION setzt tools/version.py aus dem Inhalt der App-Dateien. Nicht von Hand ändern.
const VERSION = 'a76e564c71';
const APP = 'chytay-app-' + VERSION, DATEN = 'chytay-daten';
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icons/icon-180.png', 'fonts/literata-cyrillic.woff2', 'fonts/literata-latin.woff2',
  ...['app', 'store', 'sync', 'daten', 'reader', 'einstellungen', 'cover', 'util', 'schreiben', 'pruefung', 'wort', 'dialog', 'grammatik', 'schloss'].map(n => `js/${n}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== APP && k !== DATEN).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function ablegen(req, r) {
  if (!r.ok) return r;
  const c = await caches.open(DATEN), pfad = new URL(req.url).pathname;
  await c.put(req, r.clone());
  for (const k of await c.keys()) if (new URL(k.url).pathname === pfad && k.url !== req.url) c.delete(k); // ältere Fassung
  return r;
}
// Verzeichnis: Netz zuerst, nach 2,5 s ohne Antwort der letzte Stand
async function verzeichnis(req) {
  const alt = await caches.match(req);
  const netz = fetch(req, { cache: 'no-cache' }).then(r => ablegen(req, r));
  if (!alt) return netz;
  return Promise.race([netz.then(r => r.ok ? r : alt).catch(() => alt), new Promise(f => setTimeout(() => f(alt), 2500))]);
}
// Texte und Wörterbuch tragen ihren Prüfwert in der Adresse und ändern sich darunter nie
async function fest(req) {
  return await caches.match(req) || fetch(req).then(r => ablegen(req, r)).catch(async e => await caches.match(req, { ignoreSearch: true }) || Promise.reject(e));
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/data/texts.json')) return e.respondWith(verzeichnis(e.request));
  if (u.pathname.includes('/data/')) return e.respondWith(fest(e.request));
  e.respondWith(caches.open(APP).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
