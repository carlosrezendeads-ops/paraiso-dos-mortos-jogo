// Paraíso dos Mortos — app instalado: confere cada arquivo com o site (rede primeiro, "no-cache" = só baixa
// de novo o que mudou) e guarda uma cópia; sem internet, usa a cópia guardada.
const CACHE = "paraiso-dos-mortos";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "./index.html"]).catch(() => {}))); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const chave = url.origin + url.pathname;
  e.respondWith(fetch(req, { cache: "no-cache" }).then(r => {
    if (r.ok && r.status === 200) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(chave, cp)); }
    return r;
  }).catch(() => caches.open(CACHE).then(c => c.match(chave).then(m => m || c.match(url.origin + url.pathname.replace(/[^/]*$/, "index.html"))))));
});
