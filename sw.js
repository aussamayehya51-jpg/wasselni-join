/* وصّلني — join forms: opens with no internet, updates itself online */

// Cache Storage is shared by EVERY app on aussamayehya51-jpg.github.io - Coffee
// Money, Aroma Caffeh, ScamAlert and Credit Guardian all live there, and one of
// them is a real shop's till. So we only ever read from, and only ever delete,
// caches beginning with our own prefix.
const PREFIX = 'wasselni-join-';
const CACHE = PREFIX + 'v2';
const HOME = './index.html';
const ASSETS = ['./', HOME, './manifest.json', './icon-192.png', './icon-512.png'];

async function mine(req, alt) {
  const keys = (await caches.keys()).filter((k) => k.startsWith(PREFIX));
  keys.sort((a, b) => (a === CACHE ? -1 : b === CACHE ? 1 : 0));
  for (const k of keys) {
    const c = await caches.open(k);
    const hit = (await c.match(req)) || (alt ? await c.match(alt) : undefined);
    if (hit) return hit;
  }
  return undefined;
}

// Fill on install AND on activate: an install cut short used to leave an
// activated worker with an empty cache - fine-looking, and useless the first
// time the connection dies.
async function fill() {
  const c = await caches.open(CACHE);
  await Promise.all(ASSETS.map(async (u) => {
    if (await c.match(u)) return;
    try { await c.add(u); } catch (e) { /* activate will try again */ }
  }));
  return !!(await c.match(HOME));
}

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(fill()); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    fill()
      .then((ready) => (ready ? caches.keys() : []))
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isHTML) {
    // One key only - the owner's number rides in the "#n=" part of the address.
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(HOME, copy)).catch(() => {});
          return res;
        })
        .catch(() => mine(HOME))
    );
  } else {
    e.respondWith(
      mine(req).then((cached) => cached || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }))
    );
  }
});
