/* Minha Rotina — service worker
   - Funciona offline: guarda uma cópia do app no celular.
   - Atualiza sozinho: com internet, busca a versão mais nova do index.html
     (se a rede demorar mais de 4 s, abre a cópia guardada e atualiza em segundo plano).
   - NÃO guarda dados pessoais: os dados ficam no armazenamento do app (IndexedDB), no celular. */
const CACHE = 'minha-rotina-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(req.url).pathname);
  if (isPage) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r && r.ok) cache.put('./index.html', r.clone()); return r; });
      const cached = await cache.match('./index.html');
      if (!cached) return net;
      const timeout = new Promise(res => setTimeout(() => res(cached), 4000));
      e.waitUntil(net.catch(() => {}));
      try { return await Promise.race([net, timeout]); } catch (err) { return cached; }
    })());
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { if (n.ok) caches.open(CACHE).then(c => c.put(req, n.clone())); return n; })));
});
