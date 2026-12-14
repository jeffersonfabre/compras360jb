/* Compras360JB · service worker mínimo: permite instalar o app no celular (Android e iPhone).
   Não guarda dados nem páginas em cache: tudo vem sempre do servidor. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
