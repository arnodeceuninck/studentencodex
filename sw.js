---
sitemap: false
---
// Zorgt dat de codex zonder internet werkt. Jekyll zet bij elke publicatie een nieuwe VERSION in dit
// bestand. Browsers merken dat, halen alles opnieuw op en schakelen pas over als alles binnen is.
const VERSION = '{{ site.time | date: "%Y%m%d%H%M%S" }}';
const ROOT = '{{ "/" | relative_url }}';
const CACHE = `codex-${VERSION}`;
const SONG = 'lied.html', DATA = 'codices.json';
const FILES = ['', 'about/', 'iphone/', '404.html', SONG, DATA, 'manifest.webmanifest', 'assets/css/style.css', 'assets/js/codex.js',
  'assets/fonts/roboto-300.woff2', 'assets/fonts/roboto-400.woff2', 'assets/fonts/roboto-700.woff2',
  'assets/icons/favicon.png', 'assets/icons/apple-touch-icon.png', 'assets/icons/icon-192.png'];

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  try {
    await Promise.all(FILES.map(async file => {
      const answer = await fetch(`${ROOT}${file}?v=${VERSION}`, {cache: 'reload'});       // nooit een oude kopie
      if (!answer.ok && file !== '404.html') throw new Error(`${file}: ${answer.status}`);
      // opnieuw verpakt, omdat Safari geen omgeleide antwoorden aanvaardt voor een pagina
      await cache.put(ROOT + file, new Response(await answer.blob(), {headers: {'Content-Type': answer.headers.get('Content-Type') ?? ''}}));
    }));
  } catch (error) {
    await caches.delete(CACHE);          // de vorige versie blijft gewoon werken
    throw error;
  }
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('codex-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

const escape = text => String(text).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const between = (page, name, value) => page.replace(new RegExp(`<!--${name}-->[^]*?<!--/${name}-->`), () => value);

/** Een lied, ingevuld in lied.html. Zo is één bestand met alle teksten genoeg voor alle pagina's. */
async function songPage(cache, path) {
  const codices = await (await cache.match(ROOT + DATA)).json();
  const song = Object.values(codices).flat().find(s => new URL(s.url).pathname === `/${path}`);
  if (!song) return null;
  let page = await (await cache.match(ROOT + SONG)).text();
  const headphones = page.match(/<!--recording-->([^]*?)<!--\/recording-->/)[1];
  page = between(page, 'recording', song.recording ? headphones.replace('%RECORDING%', () => escape(song.recording)) : '');
  page = between(page, 'meta', [['Pagina', song.page], ['Melodie', song.melodie], ['Auteur', song.author], ['Note', song.note]]
    .filter(([, value]) => value).map(([label, value]) => `<span>${label}: ${escape(value)}</span>`).join(''));
  page = between(page, 'content', song.content ?? '').replaceAll('%TITLE%', () => escape(song.title));
  return new Response(page, {headers: {'Content-Type': 'text/html; charset=utf-8'}});
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(ROOT)) return;
  const path = url.pathname.slice(ROOT.length).replace(/^\/+/, '');
  if (path === 'sw.js') return;
  if (path === 'version') return event.respondWith(new Response(VERSION));       // voor codex.js
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const known = await cache.match(ROOT + path);
    if (known) return known;
    if (event.request.mode === 'navigate') {
      const song = await songPage(cache, path);
      if (song) return song;
    }
    try { return await fetch(event.request); }
    catch (error) {
      const missing = event.request.mode === 'navigate' && await cache.match(`${ROOT}404.html`);
      if (missing) return missing;
      throw error;
    }
  })());
});
