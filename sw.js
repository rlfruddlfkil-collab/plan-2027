// 인터넷이 되면 새 파일을, 안 되면 저장해 둔 파일을 쓴다.
const C = 'plan-2027-v3', F = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('plan-2027-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const plain = !new URL(e.request.url).search; // 로그인 코드가 붙은 주소는 보관하지 않는다
  e.respondWith(fetch(e.request).then(r => { if (r.ok && plain) { const c = r.clone(); e.waitUntil(caches.open(C).then(k => k.put(e.request, c))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
