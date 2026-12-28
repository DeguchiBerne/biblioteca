// O site mudou de endereço: apaga a cópia offline antiga e se desliga
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
    caches.keys()
        .then(nomes => Promise.all(nomes.filter(n => n.startsWith('biblioteca-')).map(n => caches.delete(n))))
        .then(() => self.registration.unregister())
));
