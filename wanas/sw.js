/* ونَس service worker — مرحلة 6: هيكل PWA + إشعارات + استقبال Push مستقبلًا.
   التخزين: هيكل التطبيق فقط، الشبكة أولًا للتنقّل حتى لا تعلق نسخة قديمة،
   ونسخة مخزنة احتياطيًا دون اتصال. إشعارات والتطبيق مقفول تحتاج خادم
   إرسال (functions/) غير مفعّل بعد؛ معالج push جاهز هنا ليوم تفعيله. */
const CACHE = 'wanas-shell-v10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL).catch(() => {}))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE)
      .map(k => caches.delete(k))))
    .then(() => clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copy));
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; }
  catch (_) { data = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(data.title || 'ونَس 🔔', {
    body: data.body || '', dir: 'rtl', lang: 'ar',
    icon: './icon.svg', badge: './icon.svg',
    tag: data.tag || ('wanas-' + Date.now()),
    data: { go: /^(home|friends|video|notifs|chats|groups|pages|discover|chat:[A-Za-z0-9_-]+)$/.test(data.go||'') ? data.go : 'notifs' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || 'notifs';
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { await c.focus(); c.postMessage({ go }); return; }
    }
    if (clients.openWindow)
      await clients.openWindow('./#go=' + encodeURIComponent(go));
  })());
});
