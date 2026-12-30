// Offline support. A release is all of its files together: they are checked against the list
// below, stored in one go and served only from that store, so a page never mixes two releases.
// `npm run stamp` writes the list, and a test fails if it is out of date.
const FILES = {
  '/': '92536c0264458472',
  '/icon-180.png': 'c81cb40f00cdcaa1',
  '/icon-192.png': '4e1036d91e19352b',
  '/icon-512.png': '2dcd466a20008130',
  '/js/board.js': 'ce3cb6d07cb355c7',
  '/js/feedback.js': '5fe7ee83e478f5d5',
  '/js/game.js': '1889c621137e3221',
  '/js/learn.js': '107542ea8b30991b',
  '/js/lesson.js': '1b3f6a4df0a54c71',
  '/js/lessons.js': 'f1822a0f942bf403',
  '/js/main.js': '9b1aeab7440ce0d5',
  '/js/pieces.js': 'eb4d63524381555b',
  '/js/rules.js': '550a37950b985375',
  '/js/training.js': '935fe40215b3a801',
  '/js/updates.js': '1e8cf367b197328b',
  '/manifest.webmanifest': '4774b2670adcfa5d',
  '/style.css': '4e6a732dfb0db140',
};
const RELEASE = 'ecded40e27eb3943';
const CACHE = `luft-${RELEASE}`;

const digest = async (data) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map((n) => n.toString(16).padStart(2, '0')).join('').slice(0, 16);
// Right after a release, some servers still have the old files for a minute or so. If the
// right ones don't arrive in time the install fails, the version in use stays, and the
// browser tries again on a later visit.
async function get([path, hash], tries = 5) {
  const response = await fetch(new Request(path, { cache: 'reload' }));
  if (response.ok && await digest(await response.clone().arrayBuffer()) === hash) return [path, response];
  if (tries <= 1) throw new Error(`${path} is not from this release`);
  await new Promise((done) => setTimeout(done, 3000));
  return get([path, hash], tries - 1);
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const files = await Promise.all(Object.entries(FILES).map((f) => get(f))), cache = await caches.open(CACHE);
    await Promise.all(files.map(([path, response]) => cache.put(path, response)));
    // The first versions mixed releases and cannot ask for the new one, so replace them at once
    if (await caches.has('luft-1')) self.skipWaiting();
  })());
});
// Later versions wait until the page says that it is a good moment
self.addEventListener('message', (e) => { if (e.data === 'use') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k.startsWith('luft-') && k !== CACHE);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    // Pages of the first versions may be broken and unable to load again by themselves. Not
    // awaited, because they need this worker to be active.
    if (old.includes('luft-1')) for (const page of await self.clients.matchAll({ type: 'window' })) page.navigate(page.url.split('#')[0]).catch(() => {});
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // The page asks which release this is, to compare with its own
  if (url.pathname === '/release') { e.respondWith(new Response(RELEASE)); return; }
  const path = e.request.mode === 'navigate' ? '/' : url.pathname;
  if (path in FILES) e.respondWith(caches.open(CACHE).then((c) => c.match(path)).then((stored) => stored ?? fetch(e.request)));
});
