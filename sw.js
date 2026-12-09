// توافق: service worker (يشتغل بدون نت، والبيانات تتحدث لما يتوفر نت)
const CACHE = "tawafuq-v9";
const FONTS = "tawafuq-fonts";
const SHELL = ["./", "index.html", "style.css", "app.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "data/models.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // الخطوط (Tajawal + Montserrat): تُحفظ أول مرة وتشتغل بعدها بدون نت
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  // البيانات: من النت أولاً (أحدث نسخة)، وإذا ما فيه نت من الذاكرة
  if (url.pathname.endsWith("/data/models.json")) {
    e.respondWith(
      fetch(e.request).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // الصور: تُحفظ أول ما تنفتح، وبعدها تشتغل بدون نت
  if (url.pathname.includes("/img/")) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  // باقي الملفات: من الذاكرة أولاً
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
