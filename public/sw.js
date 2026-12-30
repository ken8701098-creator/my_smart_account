const CACHE_NAME = 'smart-account-v2';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

const isUsable = (response, url) => {
  if (response.type === 'opaque') return true;
  // 不存在的檔案會被導向首頁 HTML，不能當成程式檔快取
  const isHtml = (response.headers.get('content-type') || '').includes('text/html');
  return response.ok && !(url.pathname.startsWith('/assets/') && isHtml);
};

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const page = await fetch('/', { cache: 'no-store' });
    const html = await page.clone().text();
    await cache.put('/', page);
    await cache.addAll(['/manifest.json', ...new Set(html.match(/\/assets\/[^"']+/g) || [])]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

// 頁面：優先取得最新版，沒有網路時才用快取
const loadPage = async request => {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put('/', response.clone());
    return response;
  } catch (error) {
    return (await cache.match('/')) || Response.error();
  }
};

// 程式檔與字型：檔名會隨內容改變，直接用快取
const loadAsset = async (request, url) => {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (isUsable(response, url)) await cache.put(request, response.clone());
  return response;
};

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') event.respondWith(loadPage(request));
  else if ((url.origin === self.location.origin && url.pathname.startsWith('/assets/')) || FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(loadAsset(request, url));
  }
});
