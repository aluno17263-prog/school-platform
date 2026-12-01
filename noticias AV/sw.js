/* Service worker: o site abre mesmo sem internet.
   Estratégia "rede primeiro": com internet, vês sempre a versão mais recente. */
const VERSAO = 'av-v1';
const BASE = ['/', '/index.html', '/style.css', '/fotos.css', '/tema.js', '/extras.js',
              '/assets/logo.png', '/assets/escola.jpg', '/404.html'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSAO);
    await Promise.all(BASE.map((u) => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const chaves = await caches.keys();
    await Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;            // Supabase, fontes, etc.: não mexer
  if (r.headers.has('range') || /\.(mp4|webm)$/i.test(u.pathname)) return; // vídeo: não guardar

  e.respondWith((async () => {
    try {
      const res = await fetch(r);
      if (res.ok && res.type === 'basic') {
        const c = await caches.open(VERSAO);
        c.put(r, res.clone());
      }
      return res;
    } catch (err) {
      const guardado = await caches.match(r);
      if (guardado) return guardado;
      if (r.mode === 'navigate') {
        const inicio = await caches.match('/');
        if (inicio) return inicio;
      }
      return new Response('Sem ligação à internet.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
