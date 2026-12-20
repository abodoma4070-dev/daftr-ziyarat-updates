/* ونَس service worker: إشعارات نظام أثناء فتح الموقع/الخلفية القريبة.
   لا Push والتطبيق مقفول تمامًا: يحتاج خادم إرسال FCM غير مفعّل. */
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(clients.claim()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || 'notifs';
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) {
        await c.focus();
        c.postMessage({ go });
        return;
      }
    }
    if (clients.openWindow) {
      await clients.openWindow('./#go=' + encodeURIComponent(go));
    }
  })());
});
