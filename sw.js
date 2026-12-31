/* Escudo Aberto — Service Worker
   Estratégia: índice e emergência = cache primeiro (com atualização ao fundo);
   cards .md = cache primeiro; o resto = rede, caindo para o cache. */
const VERSAO = "escudo-v3";            // subir a cada publicação (v3, v4…)
const ESSENCIAL = ["./", "./index.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ESSENCIAL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, {ignoreSearch: true}).then(cacheRes => {
      const rede = fetch(e.request).then(netRes => {
        if (netRes.ok) {
          const copia = netRes.clone();
          caches.open(VERSAO).then(c => c.put(e.request, copia));
        }
        return netRes;
      }).catch(() => cacheRes);
      // Cache primeiro para tudo do atlas (inclusive .md): abre na hora
      // e atualiza por trás para a próxima visita.
      return cacheRes || rede;
    })
  );
});
