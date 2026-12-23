// Service worker: deixa o site abrir sem internet.
// Arquivos do próprio site: tenta a rede primeiro (sempre a versão nova) e cai no cache se estiver offline.
// Tailwind (CDN): usa o cache e atualiza em segundo plano. A API e o resto passam direto
// (a lista de livros já é guardada pelo common.js em localStorage).
// Ao adicionar ou renomear arquivos, atualize ARQUIVOS e aumente VERSAO.
const VERSAO = 'v1';
const CACHE = 'biblioteca-' + VERSAO;
const ARQUIVOS = [
    'index.html', 'acervo.html', 'admin.html', 'manifest.json',
    'common.js', 'estatisticas.js', 'faltantes.js', 'qualidade.js',
    'estante.css', 'estatisticas.css',
    'FAVCON.jpg', 'bibliofundo.jpg', 'background_image_admin.jpg', 'AREARESTRITA.jpg', 'VISITANTE.jpg',
    'textura-couro.jpg', 'textura-madeira.jpg', 'icon-192.png'
];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(nomes => Promise.all(nomes.filter(n => n.startsWith('biblioteca-') && n !== CACHE).map(n => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    if (url.origin === location.origin) {
        e.respondWith(
            fetch(req)
                .then(res => {
                    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
                    return res;
                })
                .catch(() => caches.match(req, { ignoreSearch: true })
                    .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
        );
    } else if (url.hostname === 'cdn.tailwindcss.com') {
        e.respondWith(
            caches.match(req).then(hit => {
                const rede = fetch(req).then(res => {
                    if (res.ok || res.type === 'opaque') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
                    return res;
                }).catch(() => hit || Response.error());
                return hit || rede;
            })
        );
    }
});
