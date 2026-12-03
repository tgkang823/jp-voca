// 일본어 단어장: 오프라인 실행용 서비스 워커
// 단어장을 고친 뒤에는 아래 버전 이름을 바꾸면 예전 캐시가 정리돼요.
const CACHE = 'jp-vocab-v53';
const CORE = ['./', 'index.html', 'manifest.webmanifest?v=40', 'favicon-32.png?v=40', 'icon-180.png?v=40', 'icon-192.png?v=40', 'icon-512.png?v=40'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 소리 파일: 서비스 워커를 거치지 않고 바로 받아요. (아이폰은 소리 파일을 나눠서 받기 때문에)
  if (req.headers.has('range') || /\.(mp3|m4a|aac|ogg|wav)$/i.test(url.pathname)) return;
  // 녹음 음성 묶음 파일: 앱이 직접 받아서 기기에 따로 저장하니까 여기서는 건드리지 않아요.
  if (/\/voice\//.test(url.pathname)) return;
  // 페이지: 인터넷이 되면 저장본을 거치지 않고 항상 최신 파일을 받고, 안 되면 저장해 둔 버전을 열어요.
  if (req.mode === 'navigate') {
    const isApp = url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname);
    e.respondWith(fetch(req, { cache: 'no-store' })
      .then(res => { if (isApp && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); } return res; })
      .catch(() => isApp ? caches.match('index.html') : caches.match(req).then(hit => hit || caches.match('index.html'))));
    return;
  }
  // 아이콘, 글꼴: 저장해 둔 것을 먼저 쓰고, 없으면 받아서 저장해요.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
